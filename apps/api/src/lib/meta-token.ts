import { formatMetaError, normalizeMetaError, redactForLog, type MetaDeliveryError } from "./meta-error.js";
import { prisma } from "./prisma.js";
import { lookupAlertContext, notifyConveysTeam, shouldSendCooldownAlert } from "./team-alert.js";

const WA_GRAPH = "https://graph.facebook.com/v25.0";
const SHORT_LIVED_THRESHOLD_SEC = 45 * 86_400; // < 45 days triggers long-lived fb_exchange_token
const RENEW_WINDOW_MS = 20 * 86_400 * 1000; // Proactively exchange active expiring tokens <= 20d before expiry
const CHECK_COOLDOWN_MS = 6 * 3_600 * 1000; // Throttle background token inspection to once every 6h per org

const inFlightRefreshes = new Map<string, Promise<string | undefined>>();
const recentChecks = new Map<string, number>();

export function resetTokenRefreshCacheForTests(): void {
  inFlightRefreshes.clear();
  recentChecks.clear();
}

export interface InspectedMetaToken {
  type: string | null;
  expiresAt: Date | null;
  neverExpires: boolean;
  isValid: boolean;
  errorCode: number | null;
  errorSubcode: number | null;
  errorMessage: string | null;
}

export interface TokenTarget {
  organizationId?: string;
  phoneNumberId?: string;
  wabaId?: string;
}

/** True when Meta returned HTTP 401 or Graph OAuthException code 190 (expired / invalidated session). */
export function isMetaTokenAuthError(status: number | null | undefined, metaCode: number | null | undefined): boolean {
  return status === 401 || metaCode === 190;
}

/** Formats Meta Graph token error payloads (e.g., subcode 463 / 467) into redacted human text. */
export function extractMetaAuthReason(status: number, bodyOrErr: unknown): string {
  const me: MetaDeliveryError | null = normalizeMetaError(bodyOrErr);
  if (me) return redactForLog(formatMetaError(me)).slice(0, 500);
  if (typeof bodyOrErr === "string" && bodyOrErr.trim()) return redactForLog(bodyOrErr.trim()).slice(0, 500);
  return `Meta rejected access token (HTTP ${status})`;
}

/** Calls Graph `/debug_token` when app credentials exist. Never throws. */
export async function inspectMetaToken(
  accessToken: string,
  appId: string,
  appSecret: string,
): Promise<InspectedMetaToken | null> {
  if (!accessToken || !appId || !appSecret) return null;
  try {
    const appToken = `${appId}|${appSecret}`;
    const url = `${WA_GRAPH}/debug_token?input_token=${encodeURIComponent(accessToken)}&access_token=${encodeURIComponent(appToken)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        type?: unknown;
        expires_at?: unknown;
        is_valid?: unknown;
        error?: { code?: unknown; subcode?: unknown; message?: unknown };
      };
    };
    const d = json.data;
    if (!d) return null;
    const rawExp = typeof d.expires_at === "number" && Number.isFinite(d.expires_at) ? d.expires_at : null;
    return {
      type: typeof d.type === "string" ? d.type : null,
      neverExpires: rawExp === 0,
      expiresAt: rawExp && rawExp > 0 ? new Date(rawExp * 1000) : null,
      isValid: d.is_valid === true,
      errorCode: typeof d.error?.code === "number" ? d.error.code : null,
      errorSubcode: typeof d.error?.subcode === "number" ? d.error.subcode : null,
      errorMessage: typeof d.error?.message === "string" ? redactForLog(d.error.message).slice(0, 500) : null,
    };
  } catch {
    return null;
  }
}

/** Attempts Meta `fb_exchange_token` when a short-lived User token is detected. Never throws. */
export async function exchangeShortLivedToken(
  accessToken: string,
  appId: string,
  appSecret: string,
): Promise<{ accessToken: string; expiresIn: number | null; exchanged: boolean }> {
  if (!accessToken || !appId || !appSecret) {
    return { accessToken, expiresIn: null, exchanged: false };
  }
  try {
    const params = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: accessToken,
    });
    const res = await fetch(`${WA_GRAPH}/oauth/access_token?${params.toString()}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { accessToken, expiresIn: null, exchanged: false };
    const data = (await res.json()) as { access_token?: unknown; expires_in?: unknown };
    if (typeof data.access_token === "string" && data.access_token) {
      const expiresIn = typeof data.expires_in === "number" && Number.isFinite(data.expires_in) ? data.expires_in : null;
      return { accessToken: data.access_token, expiresIn, exchanged: true };
    }
    return { accessToken, expiresIn: null, exchanged: false };
  } catch {
    return { accessToken, expiresIn: null, exchanged: false };
  }
}

/**
 * Exchanges short-lived Embedded Signup tokens (`expires_in < 45d`) to 60-day tokens when possible,
 * and computes metadata settings (`whatsapp_token_type`, `whatsapp_token_expires_at`).
 */
export async function upgradeAndDescribeToken(opts: {
  accessToken: string;
  expiresIn?: number | null;
  appId: string;
  appSecret: string;
  skipDebug?: boolean;
}): Promise<{
  accessToken: string;
  exchanged: boolean;
  tokenType: string | null;
  expiresAtValue: string;
}> {
  let token = opts.accessToken;
  let expiresIn = typeof opts.expiresIn === "number" && Number.isFinite(opts.expiresIn) ? opts.expiresIn : null;
  let exchanged = false;

  if (expiresIn !== null && expiresIn > 0 && expiresIn < SHORT_LIVED_THRESHOLD_SEC && opts.appId && opts.appSecret) {
    const upgraded = await exchangeShortLivedToken(token, opts.appId, opts.appSecret);
    if (upgraded.exchanged) {
      token = upgraded.accessToken;
      expiresIn = upgraded.expiresIn ?? expiresIn;
      exchanged = true;
    }
  }

  let tokenType: string | null = null;
  let expiresAtValue = "";

  if (!opts.skipDebug && opts.appId && opts.appSecret) {
    const dbg = await inspectMetaToken(token, opts.appId, opts.appSecret);
    if (dbg) {
      tokenType = dbg.type;
      expiresAtValue = dbg.neverExpires ? "never" : dbg.expiresAt ? dbg.expiresAt.toISOString() : "";
    }
  }

  if (!expiresAtValue && expiresIn !== null) {
    expiresAtValue = expiresIn === 0 ? "never" : new Date(Date.now() + expiresIn * 1000).toISOString();
  }

  return { accessToken: token, exchanged, tokenType, expiresAtValue };
}

async function resolveOrganizationId(target: TokenTarget): Promise<string | null> {
  if (target.organizationId) return target.organizationId;
  try {
    if (target.phoneNumberId && typeof prisma.organization?.findFirst === "function") {
      const org = await prisma.organization.findFirst({
        where: { phoneNumberId: target.phoneNumberId },
        select: { id: true },
      });
      if (org?.id) return org.id;
    }
    if (target.wabaId && typeof prisma.organization?.findFirst === "function") {
      const org = await prisma.organization.findFirst({
        where: { whatsappBusinessAccountId: target.wabaId },
        select: { id: true },
      });
      if (org?.id) return org.id;
    }
  } catch {
    return null;
  }
  return null;
}

async function upsertSetting(organizationId: string, key: string, value: string, dataType = "string"): Promise<void> {
  if (typeof prisma.vendorSetting?.upsert !== "function") return;
  await prisma.vendorSetting.upsert({
    where: { organizationId_key: { organizationId, key } },
    create: { organizationId, key, value, dataType },
    update: { value },
  });
}

/**
 * Best-effort persistence when Meta returns HTTP 401 or Graph error 190 (`OAuthException`).
 * Surfaces `whatsapp_access_token_expired = "1"` + sanitized error message in dashboard & health checks.
 */
const TOKEN_ALERT_COOLDOWN_MS = 6 * 3_600 * 1000;

export async function recordTokenAuthFailure(target: TokenTarget, reason?: string | null): Promise<void> {
  try {
    const orgId = await resolveOrganizationId(target);
    if (!orgId) return;
    const cleanReason = reason ? redactForLog(reason).slice(0, 500) : "Meta access token expired or was invalidated.";
    const prevExpired = typeof prisma.vendorSetting?.findFirst === "function"
      ? await Promise.resolve(
          prisma.vendorSetting.findFirst({ where: { organizationId: orgId, key: "whatsapp_access_token_expired" }, select: { value: true } }),
        ).catch(() => null)
      : null;
    const wasAlreadyExpired = prevExpired?.value === "1";

    await Promise.all([
      upsertSetting(orgId, "whatsapp_access_token_expired", "1", "boolean"),
      upsertSetting(orgId, "whatsapp_token_error", cleanReason, "string"),
    ]);

    if (!wasAlreadyExpired && shouldSendCooldownAlert(`meta-token-expired:${orgId}`, TOKEN_ALERT_COOLDOWN_MS)) {
      void lookupAlertContext(prisma, orgId).then((ctx) => {
        const orgLabel = ctx.orgName || orgId;
        notifyConveysTeam({
          fromName: "WBMSG WhatsApp Health Alert",
          title: "Meta WhatsApp Access Token Expired / Invalidated",
          subject: `[Meta Token Expired] ${orgLabel}`,
          rows: [
            ["Organization", orgLabel],
            ["Organization ID", orgId],
            ["Admin Emails", ctx.adminEmails],
            ["WABA ID", target.wabaId],
            ["Phone Number ID", target.phoneNumberId],
            ["Meta Error", cleanReason],
          ],
        });
      });
    }
  } catch {
    // Never mask the primary Meta error or fail callers on diagnostics persistence.
  }
}

/** Clears token expiry flags and updates cached token type/expiry metadata when valid. */
export async function clearTokenAuthFailure(
  organizationId: string,
  meta?: { tokenType?: string | null; expiresAtValue?: string },
): Promise<void> {
  try {
    const writes: Array<Promise<void>> = [
      upsertSetting(organizationId, "whatsapp_access_token_expired", "0", "boolean"),
      upsertSetting(organizationId, "whatsapp_token_error", "", "string"),
    ];
    if (meta?.tokenType) writes.push(upsertSetting(organizationId, "whatsapp_token_type", meta.tokenType));
    if (meta?.expiresAtValue) writes.push(upsertSetting(organizationId, "whatsapp_token_expires_at", meta.expiresAtValue));
    await Promise.all(writes);
  } catch {
    // best-effort
  }
}

function isWithinRenewWindow(expiresAt: Date): boolean {
  const remaining = expiresAt.getTime() - Date.now();
  return remaining > 0 && remaining <= RENEW_WINDOW_MS;
}

/**
 * Throttled request-time check for an org's Meta WABA token (every 6h per org, deduplicated in-flight):
 * - If expiry metadata is missing, calls `/debug_token` once to backfill type/expiry (and flags dead tokens as expired).
 * - If a valid expiring token (`USER` / 60-day) has <= 20 days remaining, attempts `fb_exchange_token` before expiry
 *   and persists any renewed token to both `Organization.wabaAccessToken` and `VendorSetting`.
 * Never throws; always falls back to `currentToken`. Note: already-expired/revoked tokens cannot be renewed via API.
 */
export async function maybeRefreshExpiringToken(
  organizationId: string,
  currentToken?: string,
): Promise<string | undefined> {
  const appId = process.env["META_APP_ID"]?.trim() ?? "";
  const appSecret = process.env["META_APP_SECRET"]?.trim() ?? "";
  if (!appId || !appSecret) return currentToken;

  const existing = inFlightRefreshes.get(organizationId);
  if (existing) return existing;

  const lastChecked = recentChecks.get(organizationId);
  if (lastChecked && Date.now() - lastChecked < CHECK_COOLDOWN_MS) {
    return currentToken;
  }

  const work = (async (): Promise<string | undefined> => {
    recentChecks.set(organizationId, Date.now());
    try {
      if (typeof prisma.vendorSetting?.findMany !== "function") return currentToken;
      const rows = await prisma.vendorSetting.findMany({
        where: {
          organizationId,
          key: {
            in: [
              "whatsapp_access_token",
              "whatsapp_access_token_expired",
              "whatsapp_token_expires_at",
              "whatsapp_token_type",
            ],
          },
        },
        select: { key: true, value: true },
      });
      const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
      const token = (currentToken || map["whatsapp_access_token"] || "").trim();
      if (!token || map["whatsapp_access_token_expired"] === "1") return currentToken || token || undefined;

      const rawExp = map["whatsapp_token_expires_at"]?.trim() ?? "";
      if (rawExp === "never") return token;

      let expiresAt: Date | null = null;
      let tokenType = map["whatsapp_token_type"] || null;
      if (rawExp) {
        const parsed = new Date(rawExp);
        if (!Number.isNaN(parsed.getTime())) expiresAt = parsed;
      }

      if (!expiresAt) {
        const dbg = await inspectMetaToken(token, appId, appSecret);
        if (!dbg) return token;
        if (!dbg.isValid && isMetaTokenAuthError(null, dbg.errorCode)) {
          await recordTokenAuthFailure({ organizationId }, dbg.errorMessage ?? "Meta token expired or invalidated.");
          return token;
        }
        tokenType = dbg.type ?? tokenType;
        if (dbg.neverExpires) {
          await clearTokenAuthFailure(organizationId, { tokenType, expiresAtValue: "never" });
          return token;
        }
        if (dbg.expiresAt) {
          expiresAt = dbg.expiresAt;
          await clearTokenAuthFailure(organizationId, {
            tokenType,
            expiresAtValue: expiresAt.toISOString(),
          });
        }
      }

      if (!expiresAt || expiresAt.getTime() <= Date.now()) {
        if (expiresAt && expiresAt.getTime() <= Date.now()) {
          await recordTokenAuthFailure(
            { organizationId },
            `Meta access token expired on ${expiresAt.toISOString()}.`,
          );
        }
        return token;
      }

      if (!isWithinRenewWindow(expiresAt)) return token;

      const exchanged = await exchangeShortLivedToken(token, appId, appSecret);
      if (!exchanged.exchanged) return token;

      const newDbg = await inspectMetaToken(exchanged.accessToken, appId, appSecret);
      const newExp =
        newDbg?.expiresAt ??
        (exchanged.expiresIn && exchanged.expiresIn > 0
          ? new Date(Date.now() + exchanged.expiresIn * 1000)
          : null);
      const extended =
        Boolean(newDbg?.neverExpires) ||
        Boolean(newExp && newExp.getTime() > expiresAt.getTime() + 3_600_000);
      if (!extended) return token;

      const nextExpVal = newDbg?.neverExpires ? "never" : newExp ? newExp.toISOString() : "";
      if (typeof prisma.organization?.update === "function") {
        await prisma.organization.update({
          where: { id: organizationId },
          data: { wabaAccessToken: exchanged.accessToken },
        });
      }
      await Promise.all([
        upsertSetting(organizationId, "whatsapp_access_token", exchanged.accessToken),
        clearTokenAuthFailure(organizationId, {
          tokenType: newDbg?.type ?? tokenType,
          ...(nextExpVal ? { expiresAtValue: nextExpVal } : {}),
        }),
      ]);
      return exchanged.accessToken;
    } catch {
      return currentToken;
    } finally {
      inFlightRefreshes.delete(organizationId);
    }
  })();

  inFlightRefreshes.set(organizationId, work);
  return work;
}
