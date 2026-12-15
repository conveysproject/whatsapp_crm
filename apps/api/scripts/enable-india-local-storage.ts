/**
 * Enable Meta Cloud API India (IN) Local Storage across existing connected organizations.
 * DRY RUN by default: inspects DB + reads Meta `/{phoneNumberId}/settings` and phone status
 * without modifying Meta or the database. Pass `--apply` to execute updates.
 *
 * Usage:
 *   railway run --service Postgres pnpm --filter @WBMSG/api exec tsx scripts/enable-india-local-storage.ts [--org <id>] [--pin <6digits>] [--apply]
 */
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const WA_BASE = "https://graph.facebook.com/v25.0";
const REQUEST_TIMEOUT_MS = 15_000;

export interface ScriptArgs {
  apply: boolean;
  org?: string;
  pin?: string;
}

export function parseArgs(argv: string[]): ScriptArgs {
  let apply = false;
  let org: string | undefined;
  let pin: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--apply") {
      apply = true;
    } else if (a === "--org") {
      const next = argv[++i];
      if (!next) throw new Error("--org requires an organization ID");
      org = next;
    } else if (a === "--pin") {
      const next = argv[++i];
      if (!next || !/^\d{6}$/.test(next)) throw new Error("--pin requires a 6-digit PIN");
      pin = next;
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  if (pin && !org) {
    throw new Error("--pin can only be used together with --org <id>");
  }
  return { apply, org, pin };
}

export interface OrgTarget {
  id: string;
  name: string;
  phoneNumberId: string | null;
  wabaAccessToken: string | null;
  settings: Record<string, string>;
}

export interface ScriptDb {
  loadTargets(orgId?: string): Promise<OrgTarget[]>;
  upsertSettings(orgId: string, kv: Record<string, string>): Promise<void>;
}

export type OrgOutcome =
  | "not_connected"
  | "token_expired"
  | "already_in"
  | "skipped_coexistence"
  | "needs_pin"
  | "eligible_settings_only"
  | "eligible_reregister"
  | "enabled_settings_only"
  | "enabled_reregistered"
  | "failed_meta_read"
  | "failed_deregister_partner"
  | "failed_deregister"
  | "failed_settings"
  | "failed_reregister";

export interface OrgResult {
  orgId: string;
  name: string;
  phoneNumberId: string | null;
  outcome: OrgOutcome;
  detail?: string;
}

type MetaErrorBody = { error?: { code?: number; error_subcode?: number; message?: string } };

async function metaFetch(
  fetchFn: typeof fetch,
  path: string,
  token: string,
  init?: { method: "POST"; body: Record<string, unknown> },
): Promise<{ ok: boolean; status: number; body: Record<string, unknown> }> {
  const res = await fetchFn(`${WA_BASE}/${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init ? { "Content-Type": "application/json" } : {}),
    },
    ...(init ? { body: JSON.stringify(init.body) } : {}),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, body };
}

function formatMetaErr(res: { status: number; body: Record<string, unknown> }): string {
  const err = (res.body as MetaErrorBody).error;
  return `http_${res.status}${err?.code ? `:${err.code}` : ""}${err?.message ? ` (${err.message})` : ""}`;
}

export async function runEnableIndiaStorage(
  db: ScriptDb,
  args: ScriptArgs,
  fetchFn: typeof fetch = fetch,
  out: (line: string) => void = (l) => console.log(l),
): Promise<{ results: OrgResult[]; counts: Record<string, number> }> {
  const targets = await db.loadTargets(args.org);
  const results: OrgResult[] = [];
  const counts: Record<string, number> = {};

  out(`mode: ${args.apply ? "APPLY" : "DRY RUN (no Meta writes or DB writes)"}${args.org ? `, org=${args.org}` : `, orgs=${targets.length}`}`);

  for (const org of targets) {
    const phoneNumberId = org.settings["current_phone_number_id"]?.trim() || org.phoneNumberId?.trim() || null;
    const accessToken = org.settings["whatsapp_access_token"]?.trim() || org.wabaAccessToken?.trim() || null;
    const record = (outcome: OrgOutcome, detail?: string): OrgResult => {
      counts[outcome] = (counts[outcome] ?? 0) + 1;
      const r: OrgResult = { orgId: org.id, name: org.name, phoneNumberId, outcome, ...(detail ? { detail } : {}) };
      results.push(r);
      out(`org=${org.id} (${org.name}) phone=${phoneNumberId ?? "-"} outcome=${outcome}${detail ? ` detail=${detail}` : ""}`);
      return r;
    };

    if (!phoneNumberId || !accessToken) {
      record("not_connected");
      continue;
    }
    if (org.settings["whatsapp_access_token_expired"] === "1") {
      record("token_expired");
      continue;
    }

    try {
      const [phoneRes, settingsRes] = await Promise.all([
        metaFetch(fetchFn, `${phoneNumberId}?fields=status,platform_type,is_on_biz_app`, accessToken),
        metaFetch(fetchFn, `${phoneNumberId}/settings`, accessToken),
      ]);

      if (!phoneRes.ok && !settingsRes.ok) {
        record("failed_meta_read", formatMetaErr(settingsRes.ok ? phoneRes : settingsRes));
        continue;
      }

      const phoneInfo = phoneRes.ok
        ? (phoneRes.body as { status?: string; platform_type?: string; is_on_biz_app?: boolean })
        : {};
      const sc = settingsRes.ok
        ? (settingsRes.body as { storage_configuration?: { status?: string; data_localization_region?: string } }).storage_configuration
        : undefined;
      const isRegistered =
        phoneInfo.status === "CONNECTED" ||
        (phoneInfo.status !== "DISCONNECTED" && phoneInfo.status !== "PENDING" && phoneInfo.platform_type === "CLOUD_API");
      const pin = (args.pin && args.org === org.id ? args.pin : org.settings["wa_register_pin"]?.trim()) ?? "";

      if (sc?.status === "IN_COUNTRY_STORAGE_ENABLED" && sc?.data_localization_region === "IN") {
        // If IN storage is already configured on an unregistered number and a PIN is available, complete registration.
        if (!isRegistered && /^\d{6}$/.test(pin)) {
          if (!args.apply) {
            record("eligible_reregister", "IN storage configured; number needs /register");
            continue;
          }
          const regRes = await metaFetch(fetchFn, `${phoneNumberId}/register`, accessToken, {
            method: "POST",
            body: { messaging_product: "whatsapp", pin },
          });
          if (!regRes.ok) {
            record("failed_reregister", formatMetaErr(regRes));
            continue;
          }
          await db.upsertSettings(org.id, {
            data_localization_status: "IN_COUNTRY_STORAGE_ENABLED",
            data_localization_region: "IN",
            wa_register_pin: pin,
          });
          record("enabled_reregistered");
          continue;
        }
        if (
          args.apply &&
          (org.settings["data_localization_status"] !== "IN_COUNTRY_STORAGE_ENABLED" || org.settings["data_localization_region"] !== "IN")
        ) {
          await db.upsertSettings(org.id, { data_localization_status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" });
        }
        record("already_in");
        continue;
      }

      if (phoneInfo.is_on_biz_app === true) {
        record("skipped_coexistence", "Business App Coexistence does not support Cloud API local storage");
        continue;
      }

      if (!settingsRes.ok) {
        record("failed_meta_read", formatMetaErr(settingsRes));
        continue;
      }

      if (isRegistered && !/^\d{6}$/.test(pin)) {
        record("needs_pin", "registered number has no stored 6-digit wa_register_pin");
        continue;
      }

      if (!args.apply) {
        record(isRegistered ? "eligible_reregister" : "eligible_settings_only");
        continue;
      }

      if (isRegistered) {
        const deregRes = await metaFetch(fetchFn, `${phoneNumberId}/deregister`, accessToken, { method: "POST", body: {} });
        if (!deregRes.ok) {
          const msg = (((deregRes.body as MetaErrorBody).error?.message) ?? "").toLowerCase();
          if (msg.includes("shared account or integration dependencies") || msg.includes("disconnect the partner integration")) {
            record("failed_deregister_partner", formatMetaErr(deregRes));
          } else {
            record("failed_deregister", formatMetaErr(deregRes));
          }
          continue;
        }
      }

      const setRes = await metaFetch(fetchFn, `${phoneNumberId}/settings`, accessToken, {
        method: "POST",
        body: { storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" } },
      });
      if (!setRes.ok) {
        if (isRegistered) {
          await metaFetch(fetchFn, `${phoneNumberId}/register`, accessToken, {
            method: "POST",
            body: { messaging_product: "whatsapp", pin },
          }).catch(() => undefined);
        }
        record("failed_settings", formatMetaErr(setRes));
        continue;
      }

      if (isRegistered) {
        const regRes = await metaFetch(fetchFn, `${phoneNumberId}/register`, accessToken, {
          method: "POST",
          body: { messaging_product: "whatsapp", pin },
        });
        if (!regRes.ok) {
          record("failed_reregister", formatMetaErr(regRes));
          continue;
        }
      }

      await db.upsertSettings(org.id, {
        data_localization_status: "IN_COUNTRY_STORAGE_ENABLED",
        data_localization_region: "IN",
        ...(/^\d{6}$/.test(pin) ? { wa_register_pin: pin } : {}),
      });
      record(isRegistered ? "enabled_reregistered" : "enabled_settings_only");
    } catch (err) {
      record("failed_meta_read", err instanceof Error ? err.message : "unknown_error");
    }
  }

  out(`SUMMARY: ${JSON.stringify(counts)}`);
  return { results, counts };
}

function createPrismaDb(prisma: PrismaClient): ScriptDb {
  return {
    async loadTargets(orgId?: string): Promise<OrgTarget[]> {
      const orgs = await prisma.organization.findMany({
        where: {
          status: "active",
          ...(orgId ? { id: orgId } : {}),
        },
        select: {
          id: true,
          name: true,
          phoneNumberId: true,
          wabaAccessToken: true,
          vendorSettings: {
            where: {
              key: {
                in: [
                  "current_phone_number_id",
                  "whatsapp_access_token",
                  "wa_register_pin",
                  "data_localization_status",
                  "data_localization_region",
                  "whatsapp_access_token_expired",
                ],
              },
            },
            select: { key: true, value: true },
          },
        },
        orderBy: { createdAt: "asc" },
      });
      return orgs.map((o) => ({
        id: o.id,
        name: o.name,
        phoneNumberId: o.phoneNumberId,
        wabaAccessToken: o.wabaAccessToken,
        settings: Object.fromEntries(o.vendorSettings.flatMap((s) => (s.value == null ? [] : [[s.key, s.value] as const]))),
      }));
    },
    async upsertSettings(orgId: string, kv: Record<string, string>): Promise<void> {
      await Promise.all(
        Object.entries(kv).map(([key, value]) =>
          prisma.vendorSetting.upsert({
            where: { organizationId_key: { organizationId: orgId, key } },
            create: { organizationId: orgId, key, value, dataType: "string" },
            update: { value },
          }),
        ),
      );
    },
  };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const url = process.env["DATABASE_PUBLIC_URL"] ?? process.env["DATABASE_URL"];
  if (!url) throw new Error("DATABASE_PUBLIC_URL or DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await runEnableIndiaStorage(createPrismaDb(prisma), args);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    const safe =
      e instanceof Error && /^(--|Unknown argument|DATABASE_)/.test(e.message)
        ? e.message
        : `enable-india-local-storage failed (${e instanceof Error ? e.name : "error"})`;
    console.error(safe);
    process.exit(1);
  });
}
