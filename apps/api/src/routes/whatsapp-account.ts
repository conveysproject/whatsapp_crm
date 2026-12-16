import type { FastifyPluginAsync } from "fastify";
import { canAccessSub } from "../lib/permissions.js";
import { uploadToR2 } from "../lib/r2.js";
import { inspectMetaToken, upgradeAndDescribeToken } from "../lib/meta-token.js";
import { onWhatsappConnected } from "../lib/register-phone-enqueue.js";
import { lookupAlertContext, notifyConveysTeam } from "../lib/team-alert.js";
import {
  getBusinessProfile,
  updateBusinessProfile,
  getDisplayName,
  updateDisplayName,
  syncPhoneNumbers,
  getHealthStatus,
  registerPhoneNumber,
  setTwoStepVerification,
  getPhoneInfo,
  getNewDisplayName,
  clearPhoneWebhookConfig,
  getAppAccessToken,
  uploadResumableMedia,
  syncAllMetaData,
  uploadProfilePicture,
  configureLocalStorage,
  resolveDefaultDataLocalizationRegion,
  requestMarketingMessagesOnboarding,
} from "../lib/whatsapp.js";

// GAP-S65: 7 WhatsApp webhook event types to subscribe to
const WA_SUBSCRIBED_FIELDS = [
  "messages",
  "message_template_quality_update",
  "message_template_status_update",
  "account_update",
  "history",
  "smb_app_state_sync",
  "smb_message_echoes",
] as const;

const WA_GRAPH = "https://graph.facebook.com/v25.0";

function sendOnboardingAlert(
  logger: { warn: (obj: unknown, msg: string) => void },
  subject: string,
  rows: Array<[string, string]>,
): void {
  notifyConveysTeam(
    {
      fromName: "WBMSG Onboarding Alert",
      title: subject,
      subject,
      rows,
    },
    logger,
    "[WA-ONBOARDING] team alert mail failed",
  );
}

function getApiPublicUrl(): string {
  const explicit = process.env["API_PUBLIC_URL"];
  if (explicit) return explicit.replace(/\/$/, "");
  const railwayDomain = process.env["RAILWAY_PUBLIC_DOMAIN"];
  if (railwayDomain) return `https://${railwayDomain.replace(/\/$/, "")}`;
  return "";
}

export const whatsappAccountRouter: FastifyPluginAsync = async (fastify) => {
  // Section gate: every WhatsApp account route (read and write, incl. /connect) requires the
  // settings_whatsapp sub-permission, not just settings_access (docs/prd-whatsapp-admin-role.md G2).
  fastify.addHook("preHandler", async (request, reply) => {
    const { role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_whatsapp permission required" } });
    }
  });

  fastify.get("/whatsapp-account/health-status", async (request, reply) => {
    const { organizationId } = request.auth;
    const { status, conditions, metaHealthStatus, metaHealthCheckedAt, metaHealthStale } = await getHealthStatus(organizationId);
    return reply.send({ data: { status, conditions, metaHealthStatus, metaHealthCheckedAt, metaHealthStale } });
  });

  // ── Sync all Meta data at once (cache-first architecture) ───────────────────
  fastify.post("/whatsapp-account/sync-all", async (request, reply) => {
    const { organizationId } = request.auth;
    await syncAllMetaData(organizationId);

    // Read all cached keys and return structured response
    const settings = await fastify.prisma.vendorSetting.findMany({
      where: { organizationId },
      select: { key: true, value: true },
    });
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

    return reply.send({
      data: {
        phoneInfo: {
          messagingLimitTier: map["phone_info_messaging_limit_tier"] ?? null,
          status: map["phone_info_status"] ?? null,
          isOnBizApp: map["phone_info_is_on_biz_app"] === "true",
          isPinEnabled: map["phone_info_is_pin_enabled"] === "true" || map["wa_two_step_pin_set"] === "true",
          lastOnboardedTime: map["phone_info_last_onboarded_time"] ?? null,
          syncedAt: map["phone_info_synced_at"] ?? null,
        },
        businessProfile: {
          about: map["business_profile_about"] ?? null,
          address: map["business_profile_address"] ?? null,
          email: map["business_profile_email"] ?? null,
          description: map["business_profile_description"] ?? null,
          pictureUrl: map["business_profile_picture_url"] ?? null,
          vertical: map["business_profile_vertical"] ?? null,
          syncedAt: map["business_profile_synced_at"] ?? null,
        },
        healthStatus: {
          canSendMessage: map["meta_health_status"] ?? null,
          checkedAt: map["meta_health_checked_at"] ?? null,
        },
        displayName: {
          name: map["display_name"] ?? null,
          nameStatus: map["display_name_status"] ?? null,
          newName: map["new_display_name"] ?? null,
          newNameStatus: map["new_display_name_status"] ?? null,
        },
        marketingMessages: {
          onboardingStatus: map["marketing_messages_onboarding_status"] ?? null,
        },
        syncedAt: map["phone_info_synced_at"] ?? null,
      },
    });
  });

  fastify.get("/whatsapp-account/business-profile", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await getBusinessProfile(organizationId);
    return reply.send({ data });
  });

  fastify.put<{ Body: { about?: string; address?: string; description?: string; email?: string; vertical?: string; websites?: string[] } }>(
    "/whatsapp-account/business-profile",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const data = await updateBusinessProfile(organizationId, request.body);
      return reply.send({ data });
    }
  );

  fastify.post<{ Body: { base64: string; mimeType: string } }>(
    "/whatsapp-account/business-profile/picture",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const { base64, mimeType } = request.body;
      if (!["image/jpeg", "image/png"].includes(mimeType)) {
        return reply.status(400).send({ error: "Only JPEG and PNG images are supported" });
      }
      if (Buffer.byteLength(base64, "base64") > 5 * 1024 * 1024) {
        return reply.status(400).send({ error: "Image must be under 5 MB" });
      }
      await uploadProfilePicture(organizationId, base64, mimeType);
      return reply.send({ success: true });
    }
  );

  fastify.get("/whatsapp-account/display-name", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await getDisplayName(organizationId);
    return reply.send({ data });
  });

  fastify.put<{ Body: { displayName: string } }>(
    "/whatsapp-account/display-name",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const data = await updateDisplayName(organizationId, request.body.displayName);
      return reply.send({ data });
    }
  );

  fastify.post("/whatsapp-account/sync-phone-numbers", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await syncPhoneNumbers(organizationId);
    await fastify.prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "whatsapp_phone_numbers_data" } },
      create: { organizationId, key: "whatsapp_phone_numbers_data", value: JSON.stringify(data), dataType: "json" },
      update: { value: JSON.stringify(data) },
    });
    return reply.send({ data });
  });

  fastify.post<{ Body: { phoneNumber: string; pinCode: string } }>(
    "/whatsapp-account/register-phone",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const data = await registerPhoneNumber(
        organizationId,
        request.body.phoneNumber,
        request.body.pinCode,
      );
      return reply.send({ data });
    }
  );

  fastify.post("/whatsapp-account/marketing-messages/onboard", async (request, reply) => {
    const { organizationId } = request.auth;
    try {
      const data = await requestMarketingMessagesOnboarding(organizationId);
      return reply.send({ data });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Marketing Messages onboarding failed";
      return reply.status(400).send({ error: { code: "MM_ONBOARD_FAILED", message: msg } });
    }
  });

  fastify.put<{ Body: { pinCode?: string } }>(
    "/whatsapp-account/two-step-verification",
    async (request, reply) => {
      const { organizationId } = request.auth;
      try {
        const data = await setTwoStepVerification(organizationId, request.body?.pinCode ?? "");
        return reply.send({ data });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Two-step verification failed";
        return reply.status(400).send({ error: { code: "TWO_STEP_PIN_FAILED", message: msg } });
      }
    }
  );

  fastify.post("/whatsapp-account/enable-template-analytics", async (request, reply) => {
    const { organizationId } = request.auth;
    await fastify.prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "template_analytics_status" } },
      create: { organizationId, key: "template_analytics_status", value: "enabled", dataType: "string" },
      update: { value: "enabled" },
    });
    return reply.send({ success: true });
  });

  fastify.post("/whatsapp-account/connect-webhook", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
    }
    // GAP-S65: subscribe to all 7 WABA webhook event types
    const org = await fastify.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { whatsappBusinessAccountId: true, wabaAccessToken: true },
    });
    if (org?.whatsappBusinessAccountId && org.wabaAccessToken) {
      const callbackUrl = `${getApiPublicUrl()}/v1/webhooks/whatsapp`;
      const verifyToken = process.env["WA_VERIFY_TOKEN"] ?? "";
      await fetch(`${WA_GRAPH}/${org.whatsappBusinessAccountId}/subscribed_apps`, {
        method: "POST",
        headers: { Authorization: `Bearer ${org.wabaAccessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          override_callback_uri: callbackUrl,
          verify_token: verifyToken,
          subscribed_fields: WA_SUBSCRIBED_FIELDS,
        }),
      }).catch(() => undefined);
    }
    await fastify.prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "webhook_verified_at" } },
      create: { organizationId, key: "webhook_verified_at", value: new Date().toISOString(), dataType: "string" },
      update: { value: new Date().toISOString() },
    });

    // Non-blocking: refresh all Meta data after webhook subscription update
    void syncAllMetaData(organizationId).catch(() => undefined);

    return reply.send({ success: true });
  });

  fastify.post("/whatsapp-account/disconnect-webhook", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
    }
    await fastify.prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "webhook_verified_at" } },
      create: { organizationId, key: "webhook_verified_at", value: "", dataType: "string" },
      update: { value: "" },
    });
    return reply.send({ success: true });
  });

  // ── QR Code ───────────────────────────────────────────────────────────────
  // GAP-S39: generate wa.me/{phone} QR PNG for the org's WhatsApp number (300px, low error correction)
  fastify.get<{ Querystring: { message?: string; format?: "png" | "json" } }>(
    "/whatsapp-account/qr-code",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const setting = await fastify.prisma.vendorSetting.findFirst({
        where: { organizationId, key: "current_phone_number_number" },
        select: { value: true },
      });
      if (!setting?.value) {
        return reply.status(400).send({ error: { code: "NO_PHONE_NUMBER", message: "No WhatsApp phone number found; sync phone numbers first" } });
      }
      // Strip all non-numeric chars for wa.me URL (international format)
      const phone = setting.value.replace(/\D/g, "");
      const message = request.query.message ? `?text=${encodeURIComponent(request.query.message)}` : "";
      const waUrl = `https://wa.me/${phone}${message}`;
      const QRCode = await import("qrcode");
      if (request.query.format === "json") {
        const dataUrl = await QRCode.toDataURL(waUrl, { width: 300, errorCorrectionLevel: "L" });
        return reply.send({ data: { url: waUrl, qrDataUrl: dataUrl } });
      }
      const buffer = await QRCode.toBuffer(waUrl, { type: "png", width: 300, errorCorrectionLevel: "L" });
      reply.header("Content-Type", "image/png");
      reply.header("Content-Disposition", "inline; filename=whatsapp-qr.png");
      return reply.send(buffer);
    }
  );

  // ── Business verification document upload ────────────────────────────────
  fastify.post("/whatsapp-account/verification-upload", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await request.file({ limits: { fileSize: 5 * 1024 * 1024 } }); // 5 MB max
    if (!data) {
      return reply.status(400).send({ error: { code: "NO_FILE", message: "No file uploaded" } });
    }

    const ext = (data.filename.split(".").pop() ?? "").toLowerCase();
    const allowedExts = ["pdf", "jpg", "jpeg", "png"];
    if (!allowedExts.includes(ext)) {
      // Drain stream to avoid memory leak
      data.file.resume();
      return reply.status(400).send({ error: { code: "INVALID_TYPE", message: "Only PDF, JPG and PNG files are supported" } });
    }

    const chunks: Buffer[] = [];
    for await (const chunk of data.file) chunks.push(chunk as Buffer);
    const buf = Buffer.concat(chunks);

    const mimeMap: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
    const mimeType = mimeMap[ext] ?? "application/octet-stream";
    const { url } = await uploadToR2(buf, `${organizationId}/verification`, mimeType);

    await fastify.prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "verification_document_url" } },
      create: { organizationId, key: "verification_document_url", value: url, dataType: "string" },
      update: { value: url },
    });

    fastify.log.info({ organizationId, userId: request.auth.userId, filename: data.filename }, "[WA-UPLOAD] verification document uploaded");
    const org = typeof fastify.prisma.organization.findUnique === "function"
      ? await fastify.prisma.organization.findUnique({ where: { id: organizationId }, select: { name: true, phone: true } }).catch(() => null)
      : null;
    sendOnboardingAlert(fastify.log, `[Onboarding] Verification doc uploaded — ${org?.name ?? organizationId}`, [
      ["Organization", org?.name ?? organizationId],
      ["Organization ID", organizationId],
      ["Phone", org?.phone ?? ""],
      ["Filename", data.filename],
      ["Document URL", url],
    ]);

    return reply.send({ data: { url, filename: data.filename, sizeBytes: buf.byteLength } });
  });

  // ── Meta popup abandonment telemetry ──────────────────────────────────────
  fastify.post<{
    Body: { reason: string; step?: string; errorMessage?: string; isSMB?: boolean; flow?: string };
  }>(
    "/whatsapp-account/connect-abort",
    {
      schema: {
        body: {
          type: "object",
          required: ["reason"],
          properties: {
            reason: { type: "string", maxLength: 64 },
            step: { type: "string", maxLength: 128 },
            errorMessage: { type: "string", maxLength: 500 },
            isSMB: { type: "boolean" },
            flow: { type: "string", maxLength: 32 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { organizationId, userId } = request.auth;
      const { reason, step, errorMessage, isSMB, flow } = request.body;
      const payload = { reason, step: step ?? null, errorMessage: errorMessage ?? null, isSMB: !!isSMB, flow: flow ?? "onboarding", at: new Date().toISOString() };
      fastify.log.warn({ organizationId, userId, ...payload }, "[WA-CONNECT-ABORT] Meta popup did not complete");
      await fastify.prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "last_connect_abort" } },
        create: { organizationId, key: "last_connect_abort", value: JSON.stringify(payload), dataType: "json" },
        update: { value: JSON.stringify(payload) },
      }).catch(() => undefined);
      void lookupAlertContext(fastify.prisma, organizationId, userId).then((ctx) => {
        const orgLabel = ctx.orgName || organizationId;
        sendOnboardingAlert(fastify.log, `[WhatsApp Connect Aborted] ${orgLabel} (${reason})`, [
          ["Organization", orgLabel],
          ["Organization ID", organizationId],
          ["User", ctx.userName || userId],
          ["User Email", ctx.userEmail],
          ["Phone", ctx.userPhone || ctx.orgPhone],
          ["Reason", reason],
          ["Flow", flow ?? "onboarding"],
          ["Step", step ?? ""],
          ["Coexistence (SMB)", isSMB ? "Yes" : "No"],
          ["Error", errorMessage ?? ""],
        ]);
      });
      return reply.send({ ok: true });
    }
  );

  // ── Assisted WhatsApp onboarding request ──────────────────────────────────
  fastify.post<{
    Body: { phone?: string; note?: string; mode?: string; lastError?: string };
  }>(
    "/whatsapp-account/assisted-setup",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "1 hour",
          keyGenerator: (req) => `assisted-setup:${req.auth?.organizationId ?? req.ip}`,
        },
      },
      schema: {
        body: {
          type: "object",
          properties: {
            phone: { type: "string", maxLength: 40 },
            note: { type: "string", maxLength: 1000 },
            mode: { type: "string", maxLength: 40 },
            lastError: { type: "string", maxLength: 500 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const { organizationId, userId } = request.auth;
      const phone = request.body.phone?.trim() ?? "";
      const note = request.body.note?.trim() ?? "";
      const mode = request.body.mode?.trim() ?? "";
      const lastError = request.body.lastError?.trim() ?? "";
      const now = new Date().toISOString();

      await fastify.prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "assisted_setup_request" } },
        create: {
          organizationId,
          key: "assisted_setup_request",
          value: JSON.stringify({ userId, phone, note, mode, lastError, requestedAt: now }),
          dataType: "json",
        },
        update: { value: JSON.stringify({ userId, phone, note, mode, lastError, requestedAt: now }) },
      });

      const [org, user, docSetting] = await Promise.all([
        typeof fastify.prisma.organization.findUnique === "function"
          ? fastify.prisma.organization.findUnique({ where: { id: organizationId }, select: { name: true, phone: true } }).catch(() => null)
          : null,
        typeof fastify.prisma.user?.findUnique === "function"
          ? fastify.prisma.user.findUnique({ where: { id: userId }, select: { email: true, fullName: true, mobileNumber: true } }).catch(() => null)
          : null,
        typeof fastify.prisma.vendorSetting.findFirst === "function"
          ? fastify.prisma.vendorSetting.findFirst({ where: { organizationId, key: "verification_document_url" }, select: { value: true } }).catch(() => null)
          : null,
      ]);

      fastify.log.info({ organizationId, userId, mode }, "[WA-ASSISTED-SETUP] customer requested onboarding help");
      sendOnboardingAlert(fastify.log, `[Assisted Setup Request] ${org?.name ?? organizationId}`, [
        ["Organization", org?.name ?? organizationId],
        ["Organization ID", organizationId],
        ["User", user?.fullName ?? userId],
        ["User Email", user?.email ?? ""],
        ["Contact Phone", phone || user?.mobileNumber || org?.phone || ""],
        ["Mode", mode],
        ["Last Error", lastError],
        ["Customer Note", note],
        ["Verification Document", docSetting?.value ?? ""],
      ]);

      return reply.send({ ok: true });
    }
  );

  // GAP-S57: generate QR for an arbitrary URL (e.g. UPI address)
  fastify.get<{ Querystring: { url: string } }>(
    "/whatsapp-account/url-qr",
    async (request, reply) => {
      const { url } = request.query;
      if (!url) return reply.status(400).send({ error: "url required" });
      const QRCode = await import("qrcode");
      const buffer = await QRCode.toBuffer(url, { type: "png", width: 300, errorCorrectionLevel: "L" });
      reply.header("Content-Type", "image/png");
      reply.header("Content-Disposition", "inline; filename=url-qr.png");
      return reply.send(buffer);
    }
  );

  fastify.post<{
    Body: {
      code: string;
      wabaId?: string;
      phoneNumberId?: string;
      businessId?: string;
      pageIds?: string[];
      instagramAccountIds?: string[];
      isSMB?: boolean;
      flow?: "onboarding" | "reconnect";
      redirectUri?: string;
      forceRegister?: boolean;
    };
  }>("/whatsapp-account/connect", async (request, reply) => {
    const { organizationId } = request.auth;
    const {
      code,
      wabaId: bodyWabaId,
      phoneNumberId: bodyPhoneNumberId,
      businessId: bodyBusinessId,
      pageIds: bodyPageIds,
      instagramAccountIds: bodyInstagramAccountIds,
      isSMB = false,
      flow = "reconnect",
      redirectUri,
      forceRegister = false,
    } = request.body;

    const pageIds = bodyPageIds ?? [];
    const instagramAccountIds = bodyInstagramAccountIds ?? [];

    fastify.log.info({ body: { ...request.body, code: request.body.code ? `${request.body.code.slice(0, 20)}…` : "MISSING" }, organizationId }, "[WA-CONNECT] 1. request received");

    if (!code) {
      return reply.status(400).send({ error: { code: "MISSING_CODE", message: "code is required" } });
    }

    const appId = process.env["META_APP_ID"] ?? "";
    const appSecret = process.env["META_APP_SECRET"] ?? "";
    fastify.log.info({ appIdSet: !!appId, appSecretSet: !!appSecret }, "[WA-CONNECT] 2. app credentials check");
    if (!appId || !appSecret) {
      return reply.status(500).send({ error: { code: "APP_NOT_CONFIGURED", message: "Facebook app credentials not configured" } });
    }

    const tokenReqBody = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      code,
      ...(redirectUri ? { redirect_uri: redirectUri } : {}),
    });
    fastify.log.info({
      url: `${WA_GRAPH}/oauth/access_token`,
      params: { client_id: appId, redirect_uri: redirectUri ?? "(none)", code_length: code.length },
    }, "[WA-CONNECT] 3. token exchange request");

    const tokenRes = await fetch(`${WA_GRAPH}/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenReqBody,
    });
    const tokenRawText = await tokenRes.text();
    fastify.log.info({ status: tokenRes.status, body: tokenRawText }, "[WA-CONNECT] 4. token exchange response");
    if (!tokenRes.ok) {
      let errMsg = "Failed to exchange code for token";
      try { errMsg = (JSON.parse(tokenRawText) as { error?: { message?: string } }).error?.message ?? errMsg; } catch { /* ignore */ }
      return reply.status(400).send({ error: { code: "TOKEN_EXCHANGE_FAILED", message: errMsg } });
    }
    const { access_token: rawAccessToken, expires_in: rawExpiresIn } = JSON.parse(tokenRawText) as {
      access_token: string;
      expires_in?: number;
    };
    const tokenMeta = await upgradeAndDescribeToken({
      accessToken: rawAccessToken,
      expiresIn: typeof rawExpiresIn === "number" ? rawExpiresIn : null,
      appId,
      appSecret,
      skipDebug: Boolean(bodyWabaId || bodyBusinessId),
    });
    const accessToken = tokenMeta.accessToken;
    fastify.log.info(
      { access_token_length: accessToken.length, exchanged: tokenMeta.exchanged, tokenType: tokenMeta.tokenType ?? "unknown" },
      "[WA-CONNECT] 5. access token obtained",
    );

    // Step 2: resolve WABA ID (from body → debug_token → /me/businesses fallback)
    let wabaId = bodyWabaId ?? "";
    fastify.log.info({ wabaId_from_body: wabaId, phoneNumberId_from_body: bodyPhoneNumberId }, "[WA-CONNECT] 3. body-provided IDs");

    // Approach A: businessId from v4 session event — most reliable, avoids debug_token round-trip
    if (!wabaId && bodyBusinessId) {
      try {
        const url = `${WA_GRAPH}/${bodyBusinessId}/whatsapp_business_accounts?access_token=${encodeURIComponent(accessToken)}`;
        fastify.log.info({ url: url.replace(accessToken, "***"), businessId: bodyBusinessId }, "[WA-CONNECT] 7-A. businessId direct WABA lookup");
        const r = await fetch(url);
        const d = await r.json() as { data?: Array<{ id: string }> };
        fastify.log.info({ status: r.status, body: d }, "[WA-CONNECT] 7-A result");
        if (r.ok) wabaId = d.data?.[0]?.id ?? "";
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 7-A businessId lookup failed");
      }
    }

    // Approach B (legacy): debug_token
    let debugGrantedBusinessId = "";
    if (!wabaId) {
      try {
        const appToken = `${appId}|${appSecret}`;
        const debugUrl = `${WA_GRAPH}/debug_token?input_token=${encodeURIComponent(accessToken)}&access_token=${encodeURIComponent(appToken)}`;
        fastify.log.info({ url: debugUrl.replace(accessToken, "***").replace(appToken, "***") }, "[WA-CONNECT] 7a. debug_token request");
        const r = await fetch(debugUrl);
        const debugBody = await r.json() as {
          data?: {
            type?: string;
            granular_scopes?: Array<{ scope: string; target_ids?: string[] }>;
          };
          error?: { message?: string };
        };
        fastify.log.info({ status: r.status, debugBody }, "[WA-CONNECT] 7b. debug_token response");
        if (r.ok && debugBody.data) {
          const wabaScope = debugBody.data.granular_scopes?.find((s) => s.scope === "whatsapp_business_messaging");
          wabaId = wabaScope?.target_ids?.[0] ?? "";
          // save business_management Business ID for approach D fallback
          debugGrantedBusinessId = debugBody.data.granular_scopes?.find((s) => s.scope === "business_management")?.target_ids?.[0] ?? "";
          fastify.log.info({ wabaId_from_debug_token: wabaId, debugGrantedBusinessId }, "[WA-CONNECT] 7c. debug_token wabaId result");
        }
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 7. debug_token call failed");
      }
    }

    // Approach B: /me/businesses
    if (!wabaId) {
      try {
        const url = `${WA_GRAPH}/me/businesses?fields=whatsapp_business_accounts%7Bid%7D&access_token=${encodeURIComponent(accessToken)}`;
        fastify.log.info({ url: url.replace(accessToken, "***") }, "[WA-CONNECT] 8a. me/businesses request");
        const r = await fetch(url);
        const d = await r.json() as {
          data?: Array<{ whatsapp_business_accounts?: { data?: Array<{ id: string }> } }>;
        };
        fastify.log.info({ status: r.status, body: d }, "[WA-CONNECT] 8b. me/businesses response");
        wabaId = d.data?.[0]?.whatsapp_business_accounts?.data?.[0]?.id ?? "";
        fastify.log.info({ wabaId_from_businesses: wabaId }, "[WA-CONNECT] 8c. me/businesses wabaId result");
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 8. me/businesses call failed");
      }
    }

    // Approach C: /me/whatsapp_business_accounts
    if (!wabaId) {
      try {
        const url = `${WA_GRAPH}/me/whatsapp_business_accounts?access_token=${encodeURIComponent(accessToken)}`;
        fastify.log.info({ url: url.replace(accessToken, "***") }, "[WA-CONNECT] 9a. me/whatsapp_business_accounts request");
        const r = await fetch(url);
        const d = await r.json() as { data?: Array<{ id: string }> };
        fastify.log.info({ status: r.status, body: d }, "[WA-CONNECT] 9b. me/whatsapp_business_accounts response");
        wabaId = d.data?.[0]?.id ?? "";
        fastify.log.info({ wabaId_from_wba: wabaId }, "[WA-CONNECT] 9c. me/whatsapp_business_accounts wabaId result");
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 9. me/whatsapp_business_accounts call failed");
      }
    }

    // Approach D: /{businessId}/whatsapp_business_accounts using business_management scope
    if (!wabaId && debugGrantedBusinessId) {
      try {
        const url = `${WA_GRAPH}/${debugGrantedBusinessId}/whatsapp_business_accounts?access_token=${encodeURIComponent(accessToken)}`;
        fastify.log.info({ url: url.replace(accessToken, "***"), businessId: debugGrantedBusinessId }, "[WA-CONNECT] 9d. business/wba request");
        const r = await fetch(url);
        const d = await r.json() as { data?: Array<{ id: string }> };
        fastify.log.info({ status: r.status, body: d }, "[WA-CONNECT] 9e. business/wba response");
        if (r.ok) wabaId = d.data?.[0]?.id ?? "";
        fastify.log.info({ wabaId_from_business: wabaId }, "[WA-CONNECT] 9f. business/wba result");
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 9d. business/wba call failed");
      }
    }

    fastify.log.info({ wabaId_final: wabaId }, "[WA-CONNECT] 10. final wabaId");
    if (!wabaId) {
      return reply.status(400).send({ error: { code: "NO_WABA", message: "No WhatsApp Business Account found" } });
    }

    // Step 3: fetch WABA name
    let wabaName = "";
    try {
      const r = await fetch(`${WA_GRAPH}/${wabaId}?fields=name&access_token=${accessToken}`);
      const d = await r.json() as { name?: string };
      fastify.log.info({ status: r.status, wabaName: d.name }, "[WA-CONNECT] 11. WABA name fetch");
      if (r.ok) wabaName = d.name ?? "";
    } catch (e) {
      fastify.log.warn({ e }, "[WA-CONNECT] 11. WABA name fetch failed (non-fatal)");
    }

    // Step 4: resolve phone number
    let phoneNumberId = bodyPhoneNumberId ?? "";
    let displayPhoneNumber: string | null = null;
    if (phoneNumberId) {
      try {
        const r = await fetch(`${WA_GRAPH}/${phoneNumberId}?fields=display_phone_number&access_token=${accessToken}`);
        const d = await r.json() as { display_phone_number?: string };
        fastify.log.info({ status: r.status, body: d }, "[WA-CONNECT] 12a. phone number fetch (from body id)");
        if (r.ok) displayPhoneNumber = d.display_phone_number ?? null;
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 12a. phone number fetch failed (non-fatal)");
      }
    } else {
      try {
        const r = await fetch(`${WA_GRAPH}/${wabaId}/phone_numbers?fields=id,display_phone_number&access_token=${accessToken}`);
        const d = await r.json() as { data?: { id: string; display_phone_number: string }[] };
        fastify.log.info({ status: r.status, body: d }, "[WA-CONNECT] 12b. phone numbers list from WABA");
        if (r.ok) {
          const phone = d.data?.[0];
          if (phone) {
            phoneNumberId = phone.id;
            displayPhoneNumber = phone.display_phone_number;
          }
        }
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 12b. phone numbers list failed (non-fatal)");
      }
    }
    fastify.log.info({ phoneNumberId, displayPhoneNumber }, "[WA-CONNECT] 13. resolved phone number");

    // Step 4b: register phone number if not already on Cloud API (enable India IN local storage & 2-Step PIN by default)
    let registeredWithRegion: string | null = null;
    let twoStepPinConfigured = false;
    if (phoneNumberId && !isSMB) {
      try {
        const phoneInfoRes = await fetch(`${WA_GRAPH}/${phoneNumberId}?fields=status,platform_type,is_on_biz_app,is_pin_enabled&access_token=${accessToken}`);
        const phoneInfo = await phoneInfoRes.json() as { status?: string; platform_type?: string; is_on_biz_app?: boolean; is_pin_enabled?: boolean };
        fastify.log.info({ status: phoneInfoRes.status, phoneInfo }, "[WA-CONNECT] 13b. phone platform check");
        const needsRegistration =
          forceRegister ||
          phoneInfo.status === "DISCONNECTED" ||
          phoneInfo.status === "PENDING" ||
          phoneInfo.platform_type !== "CLOUD_API" ||
          phoneInfo.is_on_biz_app === true;
        if (needsRegistration) {
          const region = resolveDefaultDataLocalizationRegion();
          fastify.log.info({ phoneNumberId, platform_type: phoneInfo.platform_type, region }, "[WA-CONNECT] 13c. registering phone number");
          let settingsOk = true;
          if (region) {
            const setRes = await fetch(`${WA_GRAPH}/${phoneNumberId}/settings`, {
              method: "POST",
              headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
              body: JSON.stringify({
                storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: region },
              }),
            });
            settingsOk = setRes.ok;
            fastify.log.info({ status: setRes.status, body: await setRes.text() }, "[WA-CONNECT] 13c2. storage settings response");
          }
          const regRes = await fetch(`${WA_GRAPH}/${phoneNumberId}/register`, {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              pin: "123456",
            }),
          });
          const regBody = await regRes.text();
          if (regRes.ok) {
            twoStepPinConfigured = true;
            if (region && settingsOk) registeredWithRegion = region;
          }
          fastify.log.info({ status: regRes.status, body: regBody }, "[WA-CONNECT] 13d. phone registration response");
        } else {
          fastify.log.info("[WA-CONNECT] 13c. phone already on Cloud API — registration skipped");
          const pinSetting = typeof fastify.prisma.vendorSetting?.findFirst === "function"
            ? await fastify.prisma.vendorSetting.findFirst({
                where: { organizationId, key: "wa_register_pin" },
                select: { value: true },
              })
            : null;
          const storedPin = pinSetting?.value?.trim();
          const hasStoredPin = Boolean(storedPin && /^\d{6}$/.test(storedPin));
          if (phoneInfo.is_pin_enabled === true || hasStoredPin) {
            twoStepPinConfigured = true;
          } else if (phoneInfo.is_pin_enabled === false && phoneInfo.is_on_biz_app !== true) {
            // Auto-enable 2-Step PIN via Cloud API when the number has none active yet.
            const pinRes = await fetch(`${WA_GRAPH}/${phoneNumberId}`, {
              method: "POST",
              headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
              body: JSON.stringify({ pin: "123456" }),
            }).catch(() => null);
            if (pinRes?.ok) {
              twoStepPinConfigured = true;
              fastify.log.info({ phoneNumberId }, "[WA-CONNECT] 13c. auto-enabled 2-Step PIN");
            }
          }
          // If this org already has a stored 6-digit PIN (e.g. reconnect), ensure India (IN) local storage is applied best-effort.
          if (hasStoredPin && storedPin && phoneInfo.is_on_biz_app !== true) {
            await configureLocalStorage(organizationId, { region: resolveDefaultDataLocalizationRegion(), pin: storedPin, enable: true })
              .catch((err) => fastify.log.warn({ err: err instanceof Error ? err.message : String(err) }, "[WA-CONNECT] 13c. best-effort IN local storage update failed (non-fatal)"));
          }
        }
      } catch (e) {
        fastify.log.warn({ e }, "[WA-CONNECT] 13b. phone registration check failed (non-fatal)");
      }
    }

    // Step 5: subscribe webhooks
    const callbackUrl = `${getApiPublicUrl()}/v1/webhooks/whatsapp`;
    const verifyToken = process.env["WA_VERIFY_TOKEN"] ?? "";
    const webhookBody = { override_callback_uri: callbackUrl, verify_token: verifyToken, subscribed_fields: WA_SUBSCRIBED_FIELDS };
    fastify.log.info({ url: `${WA_GRAPH}/${wabaId}/subscribed_apps`, body: webhookBody }, "[WA-CONNECT] 14. webhook subscribe request");
    const webhookRes = await fetch(`${WA_GRAPH}/${wabaId}/subscribed_apps`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(webhookBody),
    }).catch((e) => { fastify.log.warn({ e }, "[WA-CONNECT] 14. webhook subscribe fetch threw"); return undefined; });
    if (webhookRes) {
      const webhookRaw = await webhookRes.text();
      fastify.log.info({ status: webhookRes.status, body: webhookRaw }, "[WA-CONNECT] 14b. webhook subscribe response");
    }

    // Step 5b: subscribe Facebook Page webhooks (Messenger)
    for (const pageId of pageIds) {
      const pageWebhookRes = await fetch(`${WA_GRAPH}/${pageId}/subscribed_apps`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          subscribed_fields: ["messages", "messaging_postbacks", "messaging_optins"],
        }),
      }).catch((e) => { fastify.log.warn({ e, pageId }, "[WA-CONNECT] 14c. page webhook subscribe threw"); return undefined; });
      if (pageWebhookRes) {
        const raw = await pageWebhookRes.text();
        fastify.log.info({ status: pageWebhookRes.status, pageId, body: raw }, "[WA-CONNECT] 14c. page webhook subscribe response");
      }
    }

    // Step 6: coexistence mode (SMB)
    if (isSMB) {
      const smbBody = { messaging_product: "whatsapp", sync_type: "smb_app_state_sync" };
      const smbTarget = phoneNumberId || wabaId;
      fastify.log.info({ url: `${WA_GRAPH}/${smbTarget}/smb_app_data`, body: smbBody }, "[WA-CONNECT] 15. SMB coexistence request");
      const smbRes = await fetch(`${WA_GRAPH}/${smbTarget}/smb_app_data`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(smbBody),
      }).catch((e) => { fastify.log.warn({ e }, "[WA-CONNECT] 15. SMB coexistence fetch threw"); return undefined; });
      if (smbRes) {
        const smbRaw = await smbRes.text();
        fastify.log.info({ status: smbRes.status, body: smbRaw }, "[WA-CONNECT] 15b. SMB coexistence response");
      }
    } else {
      fastify.log.info("[WA-CONNECT] 15. SMB coexistence skipped (isSMB=false)");
    }

    // Step 7: persist to Organization
    const orgData = {
      wabaAccessToken: accessToken,
      whatsappBusinessAccountId: wabaId,
      ...(phoneNumberId ? { phoneNumberId } : {}),
      ...(bodyBusinessId ? { metaBusinessId: bodyBusinessId } : {}),
      ...(pageIds[0] ? { facebookPageId: pageIds[0] } : {}),
      ...(instagramAccountIds[0] ? { instagramAccountId: instagramAccountIds[0] } : {}),
      ...(flow === "onboarding" ? { onboardingStep: phoneNumberId ? "done" : "provision_number" } : {}),
    };
    fastify.log.info({ organizationId, data: { ...orgData, wabaAccessToken: "***" } }, "[WA-CONNECT] 16. DB org update");
    try {
      await fastify.prisma.organization.update({ where: { id: organizationId }, data: orgData });
      fastify.log.info("[WA-CONNECT] 16b. DB org update OK");
    } catch (err) {
      fastify.log.error({ err }, "[WA-CONNECT] 16. DB org update FAILED");
      return reply.status(500).send({ error: { code: "DB_ERROR", message: "Failed to save connection" } });
    }

    // Step 8: persist to VendorSettings
    const settingsToSave = [
      { key: "whatsapp_access_token", value: accessToken },
      { key: "whatsapp_business_account_id", value: wabaId },
      { key: "webhook_verified_at", value: new Date().toISOString() },
      { key: "facebook_app_id", value: appId },
      { key: "whatsapp_access_token_expired", value: "0" },
      { key: "whatsapp_token_error", value: "" },
      ...(tokenMeta.tokenType ? [{ key: "whatsapp_token_type", value: tokenMeta.tokenType }] : []),
      ...(tokenMeta.expiresAtValue ? [{ key: "whatsapp_token_expires_at", value: tokenMeta.expiresAtValue }] : []),
      ...(phoneNumberId ? [{ key: "current_phone_number_id", value: phoneNumberId }] : []),
      ...(displayPhoneNumber ? [{ key: "current_phone_number_number", value: displayPhoneNumber }] : []),
      ...(bodyBusinessId ? [{ key: "meta_business_id", value: bodyBusinessId }] : []),
      ...(pageIds[0] ? [{ key: "facebook_page_id", value: pageIds[0] }] : []),
      ...(instagramAccountIds[0] ? [{ key: "instagram_account_id", value: instagramAccountIds[0] }] : []),
      ...(pageIds.length > 1 ? [{ key: "facebook_page_ids", value: JSON.stringify(pageIds) }] : []),
      ...(instagramAccountIds.length > 1 ? [{ key: "instagram_account_ids", value: JSON.stringify(instagramAccountIds) }] : []),
      ...(twoStepPinConfigured
        ? [
            { key: "wa_register_pin", value: "123456" },
            { key: "wa_two_step_pin_set", value: "true" },
          ]
        : []),
      ...(registeredWithRegion
        ? [
            { key: "data_localization_status", value: "IN_COUNTRY_STORAGE_ENABLED" },
            { key: "data_localization_region", value: registeredWithRegion },
          ]
        : []),
    ];
    fastify.log.info({
      keys: settingsToSave.map((s) => s.key),
      values: settingsToSave.map((s) => (s.key === "whatsapp_access_token" ? "***" : s.value)),
    }, "[WA-CONNECT] 17. vendor settings upsert");
    try {
      await Promise.all(
        settingsToSave.map((s) =>
          fastify.prisma.vendorSetting.upsert({
            where: { organizationId_key: { organizationId, key: s.key } },
            create: { organizationId, key: s.key, value: s.value, dataType: "string" },
            update: { value: s.value },
          })
        )
      );
      fastify.log.info("[WA-CONNECT] 17b. vendor settings upsert OK");
    } catch (err) {
      fastify.log.error({ err }, "[WA-CONNECT] 17. vendor settings upsert FAILED");
      return reply.status(500).send({ error: { code: "DB_ERROR", message: "Failed to save settings" } });
    }

    const responseData = {
      wabaId,
      wabaName,
      phoneNumberId: phoneNumberId || null,
      displayPhoneNumber,
      metaBusinessId: bodyBusinessId || null,
      facebookPageIds: pageIds,
      instagramAccountIds,
    };
    fastify.log.info({ responseData }, "[WA-CONNECT] 18. SUCCESS — sending response");

    // Non-blocking: cache all Meta data so it's ready when the user sees the success screen
    void syncAllMetaData(organizationId).catch((e) => fastify.log.warn({ e }, "[WA-CONNECT] syncAllMetaData after connect failed (non-fatal)"));
    void onWhatsappConnected(fastify.prisma, organizationId);
    void lookupAlertContext(fastify.prisma, organizationId, request.auth.userId).then((ctx) => {
      const orgLabel = ctx.orgName || wabaName || organizationId;
      sendOnboardingAlert(
        fastify.log,
        `[WhatsApp Connected] ${orgLabel}${displayPhoneNumber ? ` (${displayPhoneNumber})` : ""}`,
        [
          ["Organization", orgLabel],
          ["Organization ID", organizationId],
          ["Connected By", ctx.userName || request.auth.userId],
          ["User Email", ctx.userEmail],
          ["WABA Name", wabaName],
          ["WABA ID", wabaId],
          ["Phone Number", displayPhoneNumber ?? ""],
          ["Phone Number ID", phoneNumberId],
          ["Meta Business ID", bodyBusinessId ?? ""],
          ["India Storage Enabled", registeredWithRegion || "No"],
        ],
      );
    });

    return reply.send({ data: responseData });
  });

  // Manual connect — bypasses Embedded Signup; accepts WABA ID + access token directly
  fastify.post<{
    Body: { wabaId: string; phoneNumberId?: string; accessToken: string };
  }>("/whatsapp-account/connect-manual", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
    }
    const { wabaId, phoneNumberId: bodyPhoneNumberId, accessToken } = request.body;
    if (!wabaId || !accessToken) {
      return reply.status(400).send({ error: { code: "MISSING_FIELDS", message: "wabaId and accessToken are required" } });
    }

    const appId = process.env["META_APP_ID"] ?? "";
    const appSecret = process.env["META_APP_SECRET"] ?? "";

    // Fetch WABA name
    let wabaName = "";
    const wabaRes = await fetch(`${WA_GRAPH}/${wabaId}?fields=name&access_token=${encodeURIComponent(accessToken)}`);
    if (!wabaRes.ok) {
      const err = await wabaRes.json() as { error?: { message?: string } };
      return reply.status(400).send({ error: { code: "INVALID_WABA", message: err.error?.message ?? "Invalid WABA ID or access token" } });
    }
    wabaName = ((await wabaRes.json()) as { name?: string }).name ?? "";

    // Resolve phone number
    let phoneNumberId = bodyPhoneNumberId ?? "";
    let displayPhoneNumber: string | null = null;
    if (phoneNumberId) {
      const r = await fetch(`${WA_GRAPH}/${phoneNumberId}?fields=display_phone_number&access_token=${encodeURIComponent(accessToken)}`).catch(() => null);
      if (r?.ok) displayPhoneNumber = ((await r.json()) as { display_phone_number?: string }).display_phone_number ?? null;
    } else {
      const r = await fetch(`${WA_GRAPH}/${wabaId}/phone_numbers?fields=id,display_phone_number&access_token=${encodeURIComponent(accessToken)}`).catch(() => null);
      if (r?.ok) {
        const d = (await r.json()) as { data?: { id: string; display_phone_number: string }[] };
        const phone = d.data?.[0];
        if (phone) { phoneNumberId = phone.id; displayPhoneNumber = phone.display_phone_number; }
      }
    }

    // Subscribe webhooks
    const callbackUrl = `${getApiPublicUrl()}/v1/webhooks/whatsapp`;
    const verifyToken = process.env["WA_VERIFY_TOKEN"] ?? "";
    await fetch(`${WA_GRAPH}/${wabaId}/subscribed_apps`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ override_callback_uri: callbackUrl, verify_token: verifyToken, subscribed_fields: WA_SUBSCRIBED_FIELDS }),
    }).catch(() => undefined);

    // Persist to Organization
    await fastify.prisma.organization.update({
      where: { id: organizationId },
      data: { wabaAccessToken: accessToken, whatsappBusinessAccountId: wabaId, ...(phoneNumberId ? { phoneNumberId } : {}) },
    });

    const tokenDbg = await inspectMetaToken(accessToken, appId, appSecret);
    const expiresAtValue = tokenDbg ? (tokenDbg.neverExpires ? "never" : tokenDbg.expiresAt?.toISOString() ?? "") : "";

    // Persist to VendorSettings
    const settingsToSave = [
      { key: "whatsapp_access_token", value: accessToken },
      { key: "whatsapp_business_account_id", value: wabaId },
      { key: "webhook_verified_at", value: new Date().toISOString() },
      { key: "facebook_app_id", value: appId },
      { key: "whatsapp_access_token_expired", value: "0" },
      { key: "whatsapp_token_error", value: "" },
      ...(tokenDbg?.type ? [{ key: "whatsapp_token_type", value: tokenDbg.type }] : []),
      ...(expiresAtValue ? [{ key: "whatsapp_token_expires_at", value: expiresAtValue }] : []),
      ...(phoneNumberId ? [{ key: "current_phone_number_id", value: phoneNumberId }] : []),
      ...(displayPhoneNumber ? [{ key: "current_phone_number_number", value: displayPhoneNumber }] : []),
    ];
    await Promise.all(
      settingsToSave.map((s) =>
        fastify.prisma.vendorSetting.upsert({
          where: { organizationId_key: { organizationId, key: s.key } },
          create: { organizationId, key: s.key, value: s.value, dataType: "string" },
          update: { value: s.value },
        })
      )
    );

    // Non-blocking: cache all Meta data so it's ready when the user sees the success screen
    void syncAllMetaData(organizationId).catch(() => undefined);
    void onWhatsappConnected(fastify.prisma, organizationId);
    void lookupAlertContext(fastify.prisma, organizationId, request.auth.userId).then((ctx) => {
      const orgLabel = ctx.orgName || wabaName || organizationId;
      sendOnboardingAlert(
        fastify.log,
        `[WhatsApp Connected (Manual)] ${orgLabel}${displayPhoneNumber ? ` (${displayPhoneNumber})` : ""}`,
        [
          ["Organization", orgLabel],
          ["Organization ID", organizationId],
          ["Connected By", ctx.userName || request.auth.userId],
          ["User Email", ctx.userEmail],
          ["WABA Name", wabaName],
          ["WABA ID", wabaId],
          ["Phone Number", displayPhoneNumber ?? ""],
          ["Phone Number ID", phoneNumberId],
        ],
      );
    });

    return reply.send({ data: { wabaId, wabaName, phoneNumberId: phoneNumberId || null, displayPhoneNumber } });
  });

  // ── Phone info (messaging_limit_tier, status, is_pin_enabled) ────────────────
  fastify.get("/whatsapp-account/phone-info", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await getPhoneInfo(organizationId);
    return reply.send({ data });
  });

  // ── New display name + name_status ────────────────────────────────────────
  fastify.get("/whatsapp-account/new-display-name", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await getNewDisplayName(organizationId);
    return reply.send({ data });
  });

  // ── Clear phone-level webhook override ────────────────────────────────────
  fastify.post("/whatsapp-account/clear-phone-webhook", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await clearPhoneWebhookConfig(organizationId);
    return reply.send({ data });
  });

  // ── WABA subscribed apps (check current subscriptions) ───────────────────
  fastify.get("/whatsapp-account/subscriptions", async (request, reply) => {
    const { organizationId } = request.auth;
    const org = await fastify.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { whatsappBusinessAccountId: true, wabaAccessToken: true },
    });
    if (!org?.whatsappBusinessAccountId || !org.wabaAccessToken) {
      return reply.status(400).send({ error: { code: "NOT_CONNECTED", message: "WhatsApp not connected" } });
    }
    const res = await fetch(`${WA_GRAPH}/${org.whatsappBusinessAccountId}/subscribed_apps`, {
      headers: { Authorization: `Bearer ${org.wabaAccessToken}` },
    });
    const data = await res.json() as unknown;
    return reply.send({ data });
  });

  // ── App-level webhook: setup ──────────────────────────────────────────────
  fastify.post("/whatsapp-account/app-webhook", async (request, reply) => {
    const appId = process.env["META_APP_ID"] ?? "";
    const appSecret = process.env["META_APP_SECRET"] ?? "";
    if (!appId || !appSecret) {
      return reply.status(500).send({ error: { code: "NOT_CONFIGURED", message: "Meta app credentials not configured" } });
    }
    const { accessToken } = await getAppAccessToken(appId, appSecret);
    const callbackUrl = `${getApiPublicUrl()}/v1/webhooks/whatsapp`;
    const res = await fetch(`${WA_GRAPH}/${appId}/subscriptions?access_token=${appId}|${appSecret}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        object: "whatsapp_business_account",
        fields: WA_SUBSCRIBED_FIELDS.join(","),
        callback_url: callbackUrl,
        verify_token: process.env["WA_VERIFY_TOKEN"] ?? "",
        access_token: accessToken,
      }),
    });
    const data = await res.json() as unknown;
    return reply.send({ data });
  });

  // ── App-level webhook: remove ─────────────────────────────────────────────
  fastify.delete("/whatsapp-account/app-webhook", async (request, reply) => {
    const appId = process.env["META_APP_ID"] ?? "";
    const appSecret = process.env["META_APP_SECRET"] ?? "";
    if (!appId || !appSecret) {
      return reply.status(500).send({ error: { code: "NOT_CONFIGURED", message: "Meta app credentials not configured" } });
    }
    const res = await fetch(
      `${WA_GRAPH}/${appId}/subscriptions?access_token=${appId}|${appSecret}&object=whatsapp_business_account&fields=${WA_SUBSCRIBED_FIELDS.join(",")}`,
      { method: "DELETE" }
    );
    const data = await res.json() as unknown;
    return reply.send({ data });
  });

  // ── Resumable media upload (large files) ─────────────────────────────────
  fastify.post("/whatsapp-account/resumable-upload", async (request, reply) => {
    const { organizationId } = request.auth;
    const data = await request.file({ limits: { fileSize: 500 * 1024 * 1024 } }); // 500 MB max
    if (!data) return reply.status(400).send({ error: { code: "NO_FILE", message: "No file provided" } });
    const settings = await fastify.prisma.vendorSetting.findMany({
      where: { organizationId, key: { in: ["current_phone_number_id", "whatsapp_access_token"] } },
      select: { key: true, value: true },
    });
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
    if (!map["current_phone_number_id"] || !map["whatsapp_access_token"]) {
      return reply.status(400).send({ error: { code: "NOT_CONNECTED", message: "WhatsApp not connected" } });
    }
    const buf = await data.toBuffer();
    const result = await uploadResumableMedia(
      map["current_phone_number_id"]!,
      buf,
      data.mimetype,
      map["whatsapp_access_token"]!
    );
    return reply.send({ data: result });
  });

  fastify.post("/whatsapp-account/disconnect-account", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
    }

    // Capture what's being cleared before wiping
    const [prevSettings, prevOrg] = await Promise.all([
      fastify.prisma.vendorSetting.findMany({
        where: { organizationId, key: { in: ["whatsapp_business_account_id", "current_phone_number_number", "current_phone_number_id", "webhook_verified_at", "whatsapp_access_token"] } },
        select: { key: true, value: true },
      }),
      fastify.prisma.organization.findUnique({
        where: { id: organizationId },
        select: { whatsappBusinessAccountId: true, phoneNumberId: true, wabaAccessToken: true },
      }),
    ]);

    const settingsMap = Object.fromEntries(prevSettings.map((s) => [s.key, s.value]));
    const clearedPhoneNumber = settingsMap["current_phone_number_number"] || null;
    const clearedPhoneNumberId = settingsMap["current_phone_number_id"] || prevOrg?.phoneNumberId || null;
    const clearedWabaId = settingsMap["whatsapp_business_account_id"] || prevOrg?.whatsappBusinessAccountId || null;
    const webhookWasConnected = Boolean(settingsMap["webhook_verified_at"]);
    const accessTokenForDisconnect = settingsMap["whatsapp_access_token"] || prevOrg?.wabaAccessToken || null;

    // Remove Meta webhook subscription before wiping DB
    if (clearedWabaId && accessTokenForDisconnect) {
      await fetch(`${WA_GRAPH}/${clearedWabaId}/subscribed_apps`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessTokenForDisconnect}` },
      }).catch(() => undefined); // non-blocking; don't fail disconnect if Meta call fails
    }

    const waKeys = [
      // credentials
      "whatsapp_access_token", "whatsapp_business_account_id",
      "current_phone_number_id", "current_phone_number_number",
      "webhook_verified_at", "whatsapp_access_token_expired",
      // phone cache
      "phone_info_messaging_limit_tier", "phone_info_status",
      "phone_info_is_on_biz_app", "phone_info_is_pin_enabled",
      "phone_info_last_onboarded_time", "phone_info_synced_at",
      // business profile cache
      "business_profile_about", "business_profile_address",
      "business_profile_email", "business_profile_description",
      "business_profile_picture_url", "business_profile_vertical",
      "business_profile_websites", "business_profile_synced_at",
      // health cache
      "meta_health_status", "meta_health_checked_at",
      // display name cache
      "display_name", "display_name_status",
      "new_display_name", "new_display_name_status",
      // marketing
      "marketing_messages_onboarding_status",
      // local storage & 2-step pin
      "data_localization_status",
      "data_localization_region",
      "wa_register_pin",
      "wa_two_step_pin_set",
      // phone quality
      "phone_info_quality_rating",
      // waba status
      "waba_business_verification_status", "waba_account_review_status",
      // channel IDs
      "facebook_app_id", "facebook_page_id", "facebook_page_ids",
      "instagram_account_id", "instagram_account_ids",
      "meta_business_id",
    ];
    await Promise.all([
      fastify.prisma.vendorSetting.deleteMany({
        where: { organizationId, key: { in: waKeys } },
      }),
      fastify.prisma.organization.update({
        where: { id: organizationId },
        data: { wabaAccessToken: null, whatsappBusinessAccountId: null, phoneNumberId: null },
      }),
    ]);

    void lookupAlertContext(fastify.prisma, organizationId, request.auth.userId).then((ctx) => {
      const orgLabel = ctx.orgName || organizationId;
      sendOnboardingAlert(
        fastify.log,
        `[WhatsApp Disconnected] ${orgLabel}${clearedPhoneNumber ? ` (${clearedPhoneNumber})` : ""}`,
        [
          ["Organization", orgLabel],
          ["Organization ID", organizationId],
          ["Disconnected By", ctx.userName || request.auth.userId],
          ["User Email", ctx.userEmail],
          ["Cleared WABA ID", clearedWabaId ?? ""],
          ["Cleared Phone", clearedPhoneNumber ?? ""],
          ["Cleared Phone ID", clearedPhoneNumberId ?? ""],
          ["Webhook Was Connected", webhookWasConnected ? "Yes" : "No"],
        ],
      );
    });

    return reply.send({
      data: {
        cleared: {
          phoneNumber: clearedPhoneNumber,
          phoneNumberId: clearedPhoneNumberId,
          wabaId: clearedWabaId,
          webhookDisconnected: webhookWasConnected,
        },
      },
    });
  });
};
