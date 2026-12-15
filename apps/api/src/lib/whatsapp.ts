import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "./prisma.js";
import { onPhoneStatusPending } from "./register-phone-enqueue.js";
import { normalizeMetaError, redactForLog, type MetaDeliveryError } from "./meta-error.js";
import {
  clearTokenAuthFailure,
  extractMetaAuthReason,
  inspectMetaToken,
  isMetaTokenAuthError,
  maybeRefreshExpiringToken,
  recordTokenAuthFailure,
  type TokenTarget,
} from "./meta-token.js";
import { assertSendingAllowed } from "./billing/send-guard.js";

const WA_BASE = "https://graph.facebook.com/v25.0";

export const DEFAULT_DATA_LOCALIZATION_REGION = "IN";
export const SUPPORTED_LOCAL_STORAGE_REGIONS = [
  "IN", "AU", "ID", "JP", "SG", "KR", "DE", "CH", "GB", "BR", "BH", "ZA", "AE", "CA",
] as const;

export function resolveDefaultDataLocalizationRegion(): string {
  return DEFAULT_DATA_LOCALIZATION_REGION;
}

interface WaSendResult {
  messageId: string;
}

interface WaMessageResponse {
  messages: Array<{ id: string }>;
}

export class WaApiError extends Error {
  constructor(
    message: string,
    readonly metaCode: number | null,
    readonly metaSubcode: number | null,
    readonly metaError: MetaDeliveryError | null = null,
  ) {
    super(message);
    this.name = "WaApiError";
  }
}

type WaRawErrorPayload = { error?: { code?: number; error_subcode?: number; message?: string } };

function waErrorFromBody(prefix: string, status: number, err: WaRawErrorPayload, target?: TokenTarget): WaApiError {
  const metaCode = err.error?.code ?? null;
  if (target && isMetaTokenAuthError(status, metaCode)) {
    void recordTokenAuthFailure(target, extractMetaAuthReason(status, err));
  }
  return new WaApiError(`${prefix}: ${redactForLog(JSON.stringify(err))}`, metaCode, err.error?.error_subcode ?? null, normalizeMetaError(err));
}

async function waError(prefix: string, res: Response, target?: TokenTarget): Promise<WaApiError> {
  const err = (await res.json().catch(() => ({}))) as WaRawErrorPayload;
  return waErrorFromBody(prefix, res.status, err, target);
}

export async function sendTextMessage(
  phoneNumberId: string,
  to: string,
  text: string,
  accessToken: string
): Promise<WaSendResult> {
  // Payment-based pause: refuses the send (HTTP 402) when this organization is overdue and enforcement is on.
  await assertSendingAllowed(phoneNumberId);
  // GAP-S51: demo mode — prefix all outgoing messages with [DEMO] to prevent real sends being mistaken
  const body = process.env["IS_DEMO_MODE"] === "true" ? `[DEMO] ${text}` : text;
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { body },
    }),
  });
  if (!res.ok) {
    throw await waError("WA send failed", res, { phoneNumberId });
  }
  const data = await res.json() as WaMessageResponse;
  return { messageId: data.messages[0]!.id };
}

export async function sendMediaMessage(
  phoneNumberId: string,
  to: string,
  contentType: string,
  mediaId: string,
  caption: string | undefined,
  accessToken: string
): Promise<WaSendResult> {
  // Payment-based pause: refuses the send (HTTP 402) when this organization is overdue and enforcement is on.
  await assertSendingAllowed(phoneNumberId);
  const mediaType = contentType === "document" ? "document"
    : contentType === "video" ? "video"
    : contentType === "audio" ? "audio"
    : "image";

  // Meta requires `link` for public URLs and `id` for uploaded media IDs
  const mediaObject: Record<string, string | undefined> =
    mediaId.startsWith("http://") || mediaId.startsWith("https://")
      ? { link: mediaId }
      : { id: mediaId };
  if (caption) mediaObject.caption = caption;

  const res = await fetch(`${WA_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: mediaType,
      [mediaType]: mediaObject,
    }),
  });
  if (!res.ok) {
    throw await waError("WA media send failed", res, { phoneNumberId });
  }
  const data = await res.json() as WaMessageResponse;
  return { messageId: data.messages[0]!.id };
}

export interface WaInteractivePayload {
  type: "button" | "list" | "cta_url";
  header?:
    | { type: "text"; text: string }
    | { type: "image" | "video" | "document"; image?: { link: string }; video?: { link: string }; document?: { link: string } };
  body: { text: string };
  footer?: { text: string };
  action: Record<string, unknown>;
}

export interface WaTemplateComponent {
  type: "header" | "body" | "button" | "carousel";
  sub_type?: string;
  index?: number;
  parameters?: Array<{
    type: "text" | "image" | "video" | "document" | "payload";
    text?: string;
    payload?: string;
    parameter_name?: string;
    image?: { link: string };
    video?: { link: string };
    document?: { link: string };
  }>;
  cards?: Array<{ card_index: number; components: WaTemplateComponent[] }>;
}

export async function sendTemplateMessage(
  phoneNumberId: string,
  to: string,
  templateName: string,
  languageCode: string,
  components: WaTemplateComponent[],
  accessToken: string
): Promise<WaSendResult> {
  // Payment-based pause: refuses the send (HTTP 402) when this organization is overdue and enforcement is on.
  await assertSendingAllowed(phoneNumberId);
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: languageCode },
        ...(components.length > 0 && { components }),
      },
    }),
  });
  if (!res.ok) {
    throw await waError("WA template send failed", res, { phoneNumberId });
  }
  const data = await res.json() as WaMessageResponse;
  return { messageId: data.messages[0]!.id };
}

export async function sendInteractiveMessage(
  phoneNumberId: string,
  to: string,
  interactive: WaInteractivePayload,
  accessToken: string
): Promise<WaSendResult> {
  // Payment-based pause: refuses the send (HTTP 402) when this organization is overdue and enforcement is on.
  await assertSendingAllowed(phoneNumberId);
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive,
    }),
  });
  if (!res.ok) {
    throw await waError("WA interactive send failed", res, { phoneNumberId });
  }
  const data = await res.json() as WaMessageResponse;
  return { messageId: data.messages[0]!.id };
}

export async function sendLocationMessage(
  phoneNumberId: string,
  to: string,
  location: { latitude: string; longitude: string; name: string; address: string },
  accessToken: string
): Promise<WaSendResult> {
  // Payment-based pause: refuses the send (HTTP 402) when this organization is overdue and enforcement is on.
  await assertSendingAllowed(phoneNumberId);
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "location",
      location: {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        name: location.name,
        address: location.address,
      },
    }),
  });
  if (!res.ok) throw await waError("WA location send failed", res, { phoneNumberId });
  const data = await res.json() as WaMessageResponse;
  return { messageId: data.messages[0]!.id };
}

export function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expected = Buffer.from(`sha256=${digest}`);
  const received = Buffer.from(signature);
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}

// ── Account management helpers ────────────────────────────────────────────

export async function getBusinessProfile(organizationId: string): Promise<Record<string, unknown>> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];

  // If we have credentials, fetch fresh and update cache
  if (phoneNumberId && accessToken) {
    try {
      const res = await fetch(
        `${WA_BASE}/${phoneNumberId}/whatsapp_business_profile?fields=about,address,description,email,profile_picture_url,websites,vertical`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.ok) {
        const d = await res.json() as { data?: Array<Record<string, unknown>> };
        const bp = d.data?.[0] ?? {};
        const now = new Date().toISOString();
        // Update cache
        const cacheKeys = [
          { key: "business_profile_about", value: String(bp["about"] ?? "") },
          { key: "business_profile_address", value: String(bp["address"] ?? "") },
          { key: "business_profile_email", value: String(bp["email"] ?? "") },
          { key: "business_profile_description", value: String(bp["description"] ?? "") },
          { key: "business_profile_picture_url", value: String(bp["profile_picture_url"] ?? "") },
          { key: "business_profile_vertical", value: String(bp["vertical"] ?? "") },
          { key: "business_profile_synced_at", value: now },
        ];
        await Promise.all(cacheKeys.map((s) =>
          prisma.vendorSetting.upsert({
            where: { organizationId_key: { organizationId, key: s.key } },
            create: { organizationId, key: s.key, value: s.value, dataType: "string" },
            update: { value: s.value },
          })
        ));
        return bp;
      }
    } catch { /* fall through to cached */ }
  }

  // Return from cache
  return {
    about: map["business_profile_about"] ?? "",
    address: map["business_profile_address"] ?? "",
    email: map["business_profile_email"] ?? "",
    description: map["business_profile_description"] ?? "",
    profile_picture_url: map["business_profile_picture_url"] ?? "",
    vertical: map["business_profile_vertical"] ?? "",
  };
}

export async function updateBusinessProfile(
  organizationId: string,
  profile: { about?: string; address?: string; description?: string; email?: string; vertical?: string; websites?: string[] }
): Promise<{ success: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];

  if (phoneNumberId && accessToken) {
    const res = await fetch(`${WA_BASE}/${phoneNumberId}/whatsapp_business_profile`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...profile }),
    });
    if (!res.ok) {
      const err = await res.json() as unknown;
      throw new Error(`updateBusinessProfile failed: ${JSON.stringify(err)}`);
    }
  }

  // Update cache with new values
  const cacheUpdates: Array<{ key: string; value: string }> = [];
  if (profile.about !== undefined)       cacheUpdates.push({ key: "business_profile_about", value: profile.about });
  if (profile.address !== undefined)     cacheUpdates.push({ key: "business_profile_address", value: profile.address });
  if (profile.description !== undefined) cacheUpdates.push({ key: "business_profile_description", value: profile.description });
  if (profile.email !== undefined)       cacheUpdates.push({ key: "business_profile_email", value: profile.email });
  if (profile.vertical !== undefined)    cacheUpdates.push({ key: "business_profile_vertical", value: profile.vertical });
  if (profile.websites !== undefined)    cacheUpdates.push({ key: "business_profile_websites", value: JSON.stringify(profile.websites) });
  await Promise.all(cacheUpdates.map((s) =>
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: s.key } },
      create: { organizationId, key: s.key, value: s.value, dataType: "string" },
      update: { value: s.value },
    })
  ));

  return { success: true };
}

/**
 * Downloads an image from a public URL and uploads it to Meta's resumable
 * upload API, returning the media handle for use in template examples.
 */
export async function uploadMediaHandle(
  appId: string,
  accessToken: string,
  imageUrl: string
): Promise<string> {
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) throw new Error(`Could not fetch image from URL: ${imageUrl}`);
  const contentType = imgRes.headers.get("content-type") ?? "image/jpeg";
  const buffer = Buffer.from(await imgRes.arrayBuffer());
  const ext = contentType.includes("png") ? "example.png" : "example.jpg";

  const sessionRes = await fetch(
    `${WA_BASE}/${appId}/uploads?file_name=${encodeURIComponent(ext)}&file_length=${buffer.length}&file_type=${encodeURIComponent(contentType)}&access_token=${accessToken}`,
    { method: "POST" }
  );
  if (!sessionRes.ok) throw new Error(`Upload session failed: ${await sessionRes.text()}`);
  const { id: uploadId } = await sessionRes.json() as { id: string };

  // Step 2: POST binary data directly to the upload session ID as the path
  const uploadRes = await fetch(
    `https://graph.facebook.com/${uploadId}`,
    {
      method: "POST",
      headers: { Authorization: `OAuth ${accessToken}`, file_offset: "0", "Content-Type": contentType },
      body: new Uint8Array(buffer),
    }
  );
  if (!uploadRes.ok) throw new Error(`File upload failed: ${await uploadRes.text()}`);
  const { h: handle } = await uploadRes.json() as { h: string };
  return handle;
}

export async function uploadProfilePicture(
  organizationId: string,
  base64Data: string,
  mimeType: string
): Promise<void> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  const appId = map["facebook_app_id"];

  if (!phoneNumberId || !accessToken || !appId) {
    throw new Error("Organization not fully connected to WhatsApp");
  }

  const buffer = Buffer.from(base64Data, "base64");
  const fileName = mimeType === "image/png" ? "profile.png" : "profile.jpg";

  // Step 1: create app-level upload session
  const sessionRes = await fetch(
    `${WA_BASE}/${appId}/uploads?file_name=${encodeURIComponent(fileName)}&file_length=${buffer.length}&file_type=${encodeURIComponent(mimeType)}&access_token=${accessToken}`,
    { method: "POST" }
  );
  if (!sessionRes.ok) {
    const err = await sessionRes.text();
    throw new Error(`Upload session failed: ${err}`);
  }
  const { id: uploadId } = await sessionRes.json() as { id: string };

  // Step 2: POST binary data directly to the upload session ID as the path
  const uploadRes = await fetch(
    `https://graph.facebook.com/${uploadId}`,
    {
      method: "POST",
      headers: {
        Authorization: `OAuth ${accessToken}`,
        file_offset: "0",
        "Content-Type": mimeType,
      },
      body: new Uint8Array(buffer),
    }
  );
  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`File upload failed: ${err}`);
  }
  const { h: handle } = await uploadRes.json() as { h: string };

  // Step 3: set as profile picture
  const updateRes = await fetch(
    `${WA_BASE}/${phoneNumberId}/whatsapp_business_profile`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", profile_picture_handle: handle }),
    }
  );
  if (!updateRes.ok) {
    const err = await updateRes.text();
    throw new Error(`Profile picture update failed: ${err}`);
  }
}

export async function getDisplayName(organizationId: string): Promise<{ display_name: string }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  return { display_name: map["display_name"] ?? "" };
}

export async function updateDisplayName(
  organizationId: string,
  displayName: string
): Promise<{ success: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];

  if (phoneNumberId && accessToken) {
    const res = await fetch(`${WA_BASE}/${phoneNumberId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", new_display_name: displayName }),
    });
    if (!res.ok) {
      const err = await res.json() as unknown;
      throw new Error(`updateDisplayName failed: ${JSON.stringify(err)}`);
    }
  }

  await prisma.vendorSetting.upsert({
    where: { organizationId_key: { organizationId, key: "new_display_name" } },
    create: { organizationId, key: "new_display_name", value: displayName, dataType: "string" },
    update: { value: displayName },
  });

  return { success: true };
}

export async function syncPhoneNumbers(organizationId: string): Promise<Array<{ id: string; displayPhoneNumber: string; verifiedName: string }>> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { whatsappBusinessAccountId: true, wabaAccessToken: true },
  });
  if (!org?.whatsappBusinessAccountId || !org.wabaAccessToken) return [];

  const freshToken = (await maybeRefreshExpiringToken(organizationId, org.wabaAccessToken)) || org.wabaAccessToken;

  const res = await fetch(
    `${WA_BASE}/${org.whatsappBusinessAccountId}/phone_numbers?fields=id,display_phone_number,verified_name,code_verification_status,webhook_configuration`,
    { headers: { Authorization: `Bearer ${freshToken}` } }
  );
  if (!res.ok) {
    if (isMetaTokenAuthError(res.status, null)) {
      const body = await res.json().catch(() => null);
      void recordTokenAuthFailure({ organizationId }, extractMetaAuthReason(res.status, body));
    }
    return [];
  }
  const data = await res.json() as { data?: Array<{ id: string; display_phone_number: string; verified_name: string; webhook_configuration?: { phone_number?: string } }> };
  const phones = data.data ?? [];

  if (phones[0]) {
    const existing = await prisma.organization.findUnique({ where: { id: organizationId }, select: { phoneNumberId: true } });
    if (!existing?.phoneNumberId) {
      await prisma.organization.update({
        where: { id: organizationId },
        data: { phoneNumberId: phones[0].id },
      });
    }
    // Save as vendor settings for health check
    const upserts = [
      { key: "current_phone_number_id", value: phones[0].id },
      { key: "current_phone_number_number", value: phones[0].display_phone_number },
    ];
    await Promise.all(upserts.map((s) =>
      prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: s.key } },
        create: { organizationId, key: s.key, value: s.value, dataType: "string" },
        update: { value: s.value },
      })
    ));

    // Auto-clear phone-level webhook overrides (WhatsJet pattern)
    await Promise.allSettled(
      phones
        .filter((p) => p.webhook_configuration?.phone_number)
        .map((p) =>
          fetch(`${WA_BASE}/${p.id}`, {
            method: "POST",
            headers: { Authorization: `Bearer ${org.wabaAccessToken!}`, "Content-Type": "application/json" },
            body: JSON.stringify({ webhook_configuration: { override_callback_uri: "" } }),
          })
        )
    );
  }

  return phones.map((p) => ({ id: p.id, displayPhoneNumber: p.display_phone_number, verifiedName: p.verified_name }));
}

const HEALTH_KEYS = [
  "facebook_app_id",
  "whatsapp_access_token",
  "whatsapp_business_account_id",
  "current_phone_number_number",
  "current_phone_number_id",
  "webhook_verified_at",
] as const;

export async function getHealthStatus(
  organizationId: string
): Promise<{
  status: "healthy" | "degraded" | "disconnected";
  conditions: Record<string, boolean>;
  metaHealthStatus: string | null;
  metaHealthCheckedAt: string | null;
  metaHealthStale: boolean;
  tokenInfo: {
    expired: boolean;
    tokenType: string | null;
    expiresAt: string | null;
    error: string | null;
  };
}> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const conditions: Record<string, boolean> = {};
  for (const k of HEALTH_KEYS) {
    conditions[k] = Boolean(map[k]);
  }
  conditions["token_not_expired"] = Boolean(map["whatsapp_access_token"]) && map["whatsapp_access_token_expired"] !== "1";
  const values = Object.values(conditions);
  const status = values.every(Boolean) ? "healthy" : values.every((v) => !v) ? "disconnected" : "degraded";

  const metaHealthStatus = map["meta_health_status"] ?? null;
  const metaHealthCheckedAt = map["meta_health_checked_at"] ?? null;
  const metaHealthStale = metaHealthCheckedAt
    ? Date.now() - new Date(metaHealthCheckedAt).getTime() > 60 * 60 * 1000 // >1hr old
    : true;

  return {
    status,
    conditions,
    metaHealthStatus,
    metaHealthCheckedAt,
    metaHealthStale,
    tokenInfo: {
      expired: map["whatsapp_access_token_expired"] === "1",
      tokenType: map["whatsapp_token_type"] || null,
      expiresAt: map["whatsapp_token_expires_at"] || null,
      error: map["whatsapp_token_error"] || null,
    },
  };
}

export async function registerPhoneNumber(
  organizationId: string,
  phoneNumber: string,
  pinCode: string,
): Promise<{ success: boolean; dataLocalizationRegion: string }> {
  void phoneNumber;
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) {
    throw new Error("WhatsApp phone number ID or access token not configured");
  }
  const region = DEFAULT_DATA_LOCALIZATION_REGION;
  // Graph API v21.0+ deprecated data_localization_region on /register; apply storage_configuration via /settings first.
  const setRes = await fetch(`${WA_BASE}/${phoneNumberId}/settings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      storage_configuration: {
        status: "IN_COUNTRY_STORAGE_ENABLED",
        data_localization_region: region,
      },
    }),
  });
  if (!setRes.ok) {
    throw await waError("Setting India local storage failed", setRes, { organizationId });
  }
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/register`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      pin: pinCode,
    }),
  });
  if (!res.ok) {
    throw await waError("Phone registration failed", res, { organizationId });
  }
  await Promise.all([
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "wa_register_pin" } },
      create: { organizationId, key: "wa_register_pin", value: pinCode, dataType: "string" },
      update: { value: pinCode },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "wa_two_step_pin_set" } },
      create: { organizationId, key: "wa_two_step_pin_set", value: "true", dataType: "string" },
      update: { value: "true" },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "data_localization_status" } },
      create: { organizationId, key: "data_localization_status", value: "IN_COUNTRY_STORAGE_ENABLED", dataType: "string" },
      update: { value: "IN_COUNTRY_STORAGE_ENABLED" },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "data_localization_region" } },
      create: { organizationId, key: "data_localization_region", value: region, dataType: "string" },
      update: { value: region },
    }),
  ]);
  return { success: true, dataLocalizationRegion: region };
}

export interface LocalStorageConfig {
  status: string;
  region: string | null;
  phoneStatus: string | null;
  platformType: string | null;
  isOnBizApp: boolean;
  hasStoredPin: boolean;
}

export async function getLocalStorageConfig(organizationId: string): Promise<LocalStorageConfig> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) {
    throw new Error("WhatsApp phone number ID or access token not configured");
  }
  const [settingsRes, phoneRes] = await Promise.all([
    fetch(`${WA_BASE}/${phoneNumberId}/settings`, { headers: { Authorization: `Bearer ${accessToken}` } }),
    fetch(`${WA_BASE}/${phoneNumberId}?fields=status,platform_type,is_on_biz_app`, { headers: { Authorization: `Bearer ${accessToken}` } }),
  ]);
  if (!settingsRes.ok) {
    throw await waError("Local storage settings fetch failed", settingsRes, { organizationId });
  }
  const body = (await settingsRes.json()) as {
    storage_configuration?: { status?: string; data_localization_region?: string };
  };
  const phoneInfo = phoneRes.ok
    ? ((await phoneRes.json()) as { status?: string; platform_type?: string; is_on_biz_app?: boolean })
    : {};
  const status = body.storage_configuration?.status ?? "IN_COUNTRY_STORAGE_DISABLED";
  const region = body.storage_configuration?.data_localization_region ?? null;

  await Promise.all([
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "data_localization_status" } },
      create: { organizationId, key: "data_localization_status", value: status, dataType: "string" },
      update: { value: status },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "data_localization_region" } },
      create: { organizationId, key: "data_localization_region", value: region ?? "", dataType: "string" },
      update: { value: region ?? "" },
    }),
  ]);

  return {
    status,
    region,
    phoneStatus: phoneInfo.status ?? map["phone_info_status"] ?? null,
    platformType: phoneInfo.platform_type ?? null,
    isOnBizApp: phoneInfo.is_on_biz_app ?? (map["phone_info_is_on_biz_app"] === "true"),
    hasStoredPin: Boolean(map["wa_register_pin"]),
  };
}

export async function configureLocalStorage(
  organizationId: string,
  opts: { region?: string; pin?: string; enable?: boolean },
): Promise<{ status: string; region: string | null; alreadyEnabled?: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) {
    throw new Error("WhatsApp phone number ID or access token not configured");
  }

  const enable = opts.enable !== false;
  const region = enable
    ? (opts.region?.trim().toUpperCase() || DEFAULT_DATA_LOCALIZATION_REGION)
    : null;
  if (enable && (!region || !(SUPPORTED_LOCAL_STORAGE_REGIONS as readonly string[]).includes(region))) {
    throw new Error(`Unsupported data localization region: ${opts.region}`);
  }

  const [phoneRes, settingsRes] = await Promise.all([
    fetch(`${WA_BASE}/${phoneNumberId}?fields=status,platform_type,is_on_biz_app`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    fetch(`${WA_BASE}/${phoneNumberId}/settings`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
  ]);
  const phoneInfo = phoneRes.ok
    ? ((await phoneRes.json()) as { status?: string; platform_type?: string; is_on_biz_app?: boolean })
    : {};
  const existingSettings = settingsRes.ok
    ? ((await settingsRes.json()) as { storage_configuration?: { status?: string; data_localization_region?: string } })
    : {};

  // Idempotent short-circuit: never deregister an already-compliant number.
  if (
    enable &&
    existingSettings.storage_configuration?.status === "IN_COUNTRY_STORAGE_ENABLED" &&
    existingSettings.storage_configuration?.data_localization_region === region
  ) {
    await Promise.all([
      prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "data_localization_status" } },
        create: { organizationId, key: "data_localization_status", value: "IN_COUNTRY_STORAGE_ENABLED", dataType: "string" },
        update: { value: "IN_COUNTRY_STORAGE_ENABLED" },
      }),
      prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "data_localization_region" } },
        create: { organizationId, key: "data_localization_region", value: region ?? "", dataType: "string" },
        update: { value: region ?? "" },
      }),
    ]);
    return { status: "IN_COUNTRY_STORAGE_ENABLED", region, alreadyEnabled: true };
  }

  const isRegistered =
    phoneInfo.status === "CONNECTED" ||
    (phoneInfo.status !== "DISCONNECTED" && phoneInfo.status !== "PENDING" && phoneInfo.platform_type === "CLOUD_API");
  if (phoneInfo.is_on_biz_app === true) {
    const err = new Error(
      "Meta does not support Cloud API Local Storage while WhatsApp Business App Coexistence is active. Disconnect Business Platform in the WhatsApp Business app (switch to standalone Cloud API) before enabling India (IN) storage.",
    ) as Error & { code?: string };
    err.code = "COEXISTENCE_UNSUPPORTED";
    throw err;
  }
  const pin = opts.pin?.trim() || map["wa_register_pin"]?.trim() || "";

  if (isRegistered && !/^\d{6}$/.test(pin)) {
    const err = new Error("A 6-digit two-step verification PIN is required to re-register this phone number with local storage.") as Error & { code?: string };
    err.code = "PIN_REQUIRED";
    throw err;
  }

  if (isRegistered) {
    const deregRes = await fetch(`${WA_BASE}/${phoneNumberId}/deregister`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!deregRes.ok) {
      const errBody = (await deregRes.json().catch(() => ({}))) as WaRawErrorPayload;
      const errText = (errBody.error?.message ?? "").toLowerCase();
      if (errText.includes("shared account or integration dependencies") || errText.includes("disconnect the partner integration")) {
        const depErr = new Error(
          "Meta blocked deregistration because this number has an active partner integration or Messaging Account dependency. Use an owning Business System User token (or remove the partner app under Meta Business Settings -> Connected Apps, apply India storage while unregistered, and reconnect), or register new numbers directly with India (IN) storage.",
        ) as Error & { code?: string };
        depErr.code = "PARTNER_DEPENDENCY";
        throw depErr;
      }
      throw waErrorFromBody("Phone deregistration failed before updating local storage", deregRes.status, errBody, { organizationId });
    }
  }

  const storageBody = enable
    ? { storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: region } }
    : { storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } };

  const setRes = await fetch(`${WA_BASE}/${phoneNumberId}/settings`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(storageBody),
  });
  if (!setRes.ok) {
    // Roll back registration if we had just deregistered a live number.
    if (isRegistered && /^\d{6}$/.test(pin)) {
      await fetch(`${WA_BASE}/${phoneNumberId}/register`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", pin }),
      }).catch(() => undefined);
    }
    throw await waError("Updating local storage settings failed", setRes, { organizationId });
  }

  if (isRegistered && /^\d{6}$/.test(pin)) {
    const regRes = await fetch(`${WA_BASE}/${phoneNumberId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        pin,
      }),
    });
    if (!regRes.ok) {
      throw await waError("Re-registering phone number after updating local storage failed", regRes, { organizationId });
    }
  }

  const nextStatus = enable ? "IN_COUNTRY_STORAGE_ENABLED" : "IN_COUNTRY_STORAGE_DISABLED";
  await Promise.all([
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "data_localization_status" } },
      create: { organizationId, key: "data_localization_status", value: nextStatus, dataType: "string" },
      update: { value: nextStatus },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "data_localization_region" } },
      create: { organizationId, key: "data_localization_region", value: region ?? "", dataType: "string" },
      update: { value: region ?? "" },
    }),
    ...(/^\d{6}$/.test(pin)
      ? [
          prisma.vendorSetting.upsert({
            where: { organizationId_key: { organizationId, key: "wa_register_pin" } },
            create: { organizationId, key: "wa_register_pin", value: pin, dataType: "string" },
            update: { value: pin },
          }),
          prisma.vendorSetting.upsert({
            where: { organizationId_key: { organizationId, key: "wa_two_step_pin_set" } },
            create: { organizationId, key: "wa_two_step_pin_set", value: "true", dataType: "string" },
            update: { value: "true" },
          }),
        ]
      : []),
  ]);

  return { status: nextStatus, region };
}

export async function getPhoneInfo(
  organizationId: string
): Promise<{ messagingLimitTier: string | null; status: string | null; isOnBizApp: boolean; isPinEnabled: boolean; lastOnboardedTime: string | null }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) throw new Error("WhatsApp not configured");
  const res = await fetch(
    `${WA_BASE}/${phoneNumberId}?fields=messaging_limit_tier,status,is_on_biz_app,is_pin_enabled,last_onboarded_time`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`getPhoneInfo failed: ${await res.text()}`);
  const d = await res.json() as { messaging_limit_tier?: string; status?: string; is_on_biz_app?: boolean; is_pin_enabled?: boolean; last_onboarded_time?: string };
  return {
    messagingLimitTier: d.messaging_limit_tier ?? null,
    status: d.status ?? null,
    isOnBizApp: d.is_on_biz_app ?? false,
    isPinEnabled: d.is_pin_enabled ?? false,
    lastOnboardedTime: d.last_onboarded_time ?? null,
  };
}

// ── Cache-first Meta data sync ────────────────────────────────────────────────

/**
 * Fetches all Meta data in parallel and stores it in vendorSettings.
 * Call after connect, after sync-all, never on page load.
 */
export async function syncAllMetaData(organizationId: string): Promise<void> {
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const wabaId = map["whatsapp_business_account_id"];
  const rawAccessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !rawAccessToken || !wabaId) return;
  const accessToken = (await maybeRefreshExpiringToken(organizationId, rawAccessToken)) || rawAccessToken;

  const now = new Date().toISOString();
  let authFailureReason: string | null = null;
  const fetchMeta = async <T>(url: string, label: string): Promise<T> => {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!r.ok) {
      const body = await r.json().catch(() => null) as { error?: { code?: number } } | null;
      if (isMetaTokenAuthError(r.status, body?.error?.code ?? null) && !authFailureReason) {
        authFailureReason = extractMetaAuthReason(r.status, body);
      }
      throw new Error(`${label} fetch failed`);
    }
    return r.json() as Promise<T>;
  };

  const [phoneInfoResult, businessProfileResult, wabaInfoResult, displayNameResult, marketingResult, storageResult] =
    await Promise.allSettled([
      // 1. Phone info + quality rating
      fetchMeta<{ messaging_limit_tier?: string; status?: string; is_on_biz_app?: boolean; is_pin_enabled?: boolean; last_onboarded_time?: string; quality_rating?: string }>(
        `${WA_BASE}/${phoneNumberId}?fields=messaging_limit_tier,status,is_on_biz_app,is_pin_enabled,last_onboarded_time,quality_rating`,
        "phone_info",
      ),

      // 2. Business profile
      fetchMeta<{ data?: Array<{ about?: string; address?: string; description?: string; email?: string; profile_picture_url?: string; websites?: string[]; vertical?: string }> }>(
        `${WA_BASE}/${phoneNumberId}/whatsapp_business_profile?fields=about,address,description,email,profile_picture_url,websites,vertical`,
        "business_profile",
      ),

      // 3. WABA info: health + business verification + account review
      fetchMeta<{ health_status?: { entities?: Array<{ can_send_message?: string }> }; business_verification_status?: string; account_review_status?: string; marketing_messages_onboarding_status?: string }>(
        `${WA_BASE}/${wabaId}?fields=health_status,business_verification_status,account_review_status,marketing_messages_onboarding_status`,
        "waba_info",
      ),

      // 4. Display name
      fetchMeta<{ verified_name?: string; name_status?: string; new_display_name?: string; new_name_status?: string }>(
        `${WA_BASE}/${phoneNumberId}?fields=verified_name,name_status,new_display_name,new_name_status`,
        "display_name",
      ),

      // 5. Marketing messages onboarding status (fallback separate call if WABA call fails)
      fetchMeta<{ marketing_messages_onboarding_status?: string }>(
        `${WA_BASE}/${wabaId}?fields=marketing_messages_onboarding_status`,
        "marketing_status",
      ),

      // 6. Cloud API local storage configuration (India IN / regional storage)
      fetchMeta<{ storage_configuration?: { status?: string; data_localization_region?: string } }>(
        `${WA_BASE}/${phoneNumberId}/settings`,
        "storage_settings",
      ),
    ]);

  if (authFailureReason) {
    await recordTokenAuthFailure({ organizationId }, authFailureReason);
  } else if (phoneInfoResult.status === "fulfilled" || wabaInfoResult.status === "fulfilled") {
    const dbg = await inspectMetaToken(accessToken, process.env["META_APP_ID"] ?? "", process.env["META_APP_SECRET"] ?? "");
    const expiresAtValue = dbg ? (dbg.neverExpires ? "never" : dbg.expiresAt?.toISOString() ?? "") : "";
    await clearTokenAuthFailure(organizationId, {
      ...(dbg?.type ? { tokenType: dbg.type } : {}),
      ...(expiresAtValue ? { expiresAtValue } : {}),
    });
  }

  const upserts: Array<{ key: string; value: string }> = [];

  if (phoneInfoResult.status === "fulfilled") {
    const d = phoneInfoResult.value;
    let twoStepConfigured = d.is_pin_enabled === true || /^\d{6}$/.test(map["wa_register_pin"]?.trim() ?? "");
    // Auto-enable 2-Step PIN on connected Cloud API numbers that have no PIN set yet.
    if (d.is_pin_enabled === false && d.status === "CONNECTED" && !d.is_on_biz_app && !twoStepConfigured) {
      const autoPin = "123456";
      const pinRes = await fetch(`${WA_BASE}/${phoneNumberId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ pin: autoPin }),
      }).catch(() => null);
      if (pinRes?.ok) {
        twoStepConfigured = true;
        upserts.push({ key: "wa_register_pin", value: autoPin });
      }
    }
    upserts.push(
      { key: "phone_info_messaging_limit_tier", value: d.messaging_limit_tier ?? "" },
      { key: "phone_info_status", value: d.status ?? "" },
      { key: "phone_info_is_on_biz_app", value: String(d.is_on_biz_app ?? false) },
      { key: "phone_info_is_pin_enabled", value: String(d.is_pin_enabled ?? false) },
      ...(twoStepConfigured ? [{ key: "wa_two_step_pin_set", value: "true" }] : []),
      { key: "phone_info_last_onboarded_time", value: d.last_onboarded_time ?? "" },
      { key: "phone_info_quality_rating", value: d.quality_rating ?? "" },
      { key: "phone_info_synced_at", value: now },
    );
  }

  if (businessProfileResult.status === "fulfilled") {
    const bp = businessProfileResult.value.data?.[0] ?? {};
    upserts.push(
      { key: "business_profile_about", value: bp.about ?? "" },
      { key: "business_profile_address", value: bp.address ?? "" },
      { key: "business_profile_email", value: bp.email ?? "" },
      { key: "business_profile_description", value: bp.description ?? "" },
      { key: "business_profile_picture_url", value: bp.profile_picture_url ?? "" },
      { key: "business_profile_vertical", value: bp.vertical ?? "" },
      { key: "business_profile_websites", value: JSON.stringify(bp.websites ?? []) },
      { key: "business_profile_synced_at", value: now },
    );
  }

  if (wabaInfoResult.status === "fulfilled") {
    const w = wabaInfoResult.value;
    const entity = w.health_status?.entities?.[0];
    upserts.push(
      { key: "meta_health_status", value: entity?.can_send_message ?? "" },
      { key: "meta_health_checked_at", value: now },
      { key: "waba_business_verification_status", value: w.business_verification_status ?? "" },
      { key: "waba_account_review_status", value: w.account_review_status ?? "" },
    );
    if (w.marketing_messages_onboarding_status) {
      upserts.push({ key: "marketing_messages_onboarding_status", value: w.marketing_messages_onboarding_status });
    }
  }

  if (displayNameResult.status === "fulfilled") {
    const d = displayNameResult.value;
    upserts.push(
      { key: "display_name", value: d.verified_name ?? "" },
      { key: "display_name_status", value: d.name_status ?? "" },
      { key: "new_display_name", value: d.new_display_name ?? "" },
      { key: "new_display_name_status", value: d.new_name_status ?? "" },
    );
  }

  if (marketingResult.status === "fulfilled") {
    const d = marketingResult.value;
    if (d.marketing_messages_onboarding_status) {
      upserts.push({ key: "marketing_messages_onboarding_status", value: d.marketing_messages_onboarding_status });
    }
  }

  if (storageResult.status === "fulfilled") {
    const sc = storageResult.value.storage_configuration;
    if (sc?.status) upserts.push({ key: "data_localization_status", value: sc.status });
    if (sc?.data_localization_region !== undefined) {
      upserts.push({ key: "data_localization_region", value: sc.data_localization_region ?? "" });
    }
  }

  if (upserts.length > 0) {
    await Promise.all(
      upserts.map((s) =>
        prisma.vendorSetting.upsert({
          where: { organizationId_key: { organizationId, key: s.key } },
          create: { organizationId, key: s.key, value: s.value, dataType: "string" },
          update: { value: s.value },
        })
      )
    );
  }

  // Unregistered number found by a sync: let the auto-register job look at it (no-op while the flag is off).
  if (upserts.some((s) => s.key === "phone_info_status" && s.value === "PENDING")) {
    void onPhoneStatusPending(organizationId);
  }
}

// ── Block / Unblock contacts ──────────────────────────────────────────────────

export async function blockContact(
  organizationId: string,
  phoneNumber: string
): Promise<{ success: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) throw new Error("WhatsApp not configured");
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/block_users`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ block_users: [{ user: phoneNumber }] }),
  });
  if (!res.ok) {
    const err = await res.json() as unknown;
    throw new Error(`blockContact failed: ${JSON.stringify(err)}`);
  }
  return { success: true };
}

export async function unblockContact(
  organizationId: string,
  phoneNumber: string
): Promise<{ success: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) throw new Error("WhatsApp not configured");
  const res = await fetch(`${WA_BASE}/${phoneNumberId}/block_users`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", block_users: [{ user: phoneNumber }] }),
  });
  if (!res.ok) {
    const err = await res.json() as unknown;
    throw new Error(`unblockContact failed: ${JSON.stringify(err)}`);
  }
  return { success: true };
}

// ── Meta Template Analytics ───────────────────────────────────────────────────

export async function getMetaTemplateAnalytics(
  organizationId: string,
  params: { templateId: string; startDate: string; endDate: string }
): Promise<unknown> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const wabaId = map["whatsapp_business_account_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!wabaId || !accessToken) throw new Error("WhatsApp not configured");
  const url = `${WA_BASE}/${wabaId}/template_analytics?start=${encodeURIComponent(params.startDate)}&end=${encodeURIComponent(params.endDate)}&granularity=daily&template_ids[]=${encodeURIComponent(params.templateId)}&product_type=CONVERSATION&waba_timezone=true`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const err = await res.json() as unknown;
    throw new Error(`getMetaTemplateAnalytics failed: ${JSON.stringify(err)}`);
  }
  return res.json();
}

// ── Marketing template messages (MM Lite / Marketing Messages API) ─────────────

export interface MarketingMessageOptions {
  productPolicy?: "CLOUD_API_FALLBACK" | "STRICT";
  ttlSeconds?: number;
  messageActivitySharing?: boolean;
}

export async function sendMarketingTemplateMessage(
  phoneNumberId: string,
  to: string,
  templateName: string,
  languageCode: string,
  components: WaTemplateComponent[],
  accessToken: string,
  opts: MarketingMessageOptions = {},
): Promise<WaSendResult> {
  // Payment-based pause: refuses the send (HTTP 402) when this organization is overdue and enforcement is on.
  await assertSendingAllowed(phoneNumberId);
  const payload: Record<string, unknown> = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      ...(components.length > 0 && { components }),
    },
    product_policy: opts.productPolicy ?? "CLOUD_API_FALLBACK",
  };
  if (typeof opts.ttlSeconds === "number" && Number.isFinite(opts.ttlSeconds)) {
    payload["time_to_live"] = Math.max(43_200, Math.min(2_592_000, Math.round(opts.ttlSeconds)));
  }
  if (typeof opts.messageActivitySharing === "boolean") {
    payload["message_activity_sharing"] = opts.messageActivitySharing;
  }

  const res = await fetch(`${WA_BASE}/${phoneNumberId}/marketing_messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await waError("WA marketing template send failed", res, { phoneNumberId });
  }
  const data = await res.json() as WaMessageResponse;
  return { messageId: data.messages[0]!.id };
}

export async function getMarketingMessagesOnboardingStatus(
  organizationId: string,
): Promise<{ onboardingStatus: string | null; metaBusinessId: string | null; enabled: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: {
      organizationId,
      key: { in: ["whatsapp_business_account_id", "whatsapp_access_token", "meta_business_id", "marketing_messages_onboarding_status"] },
    },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const wabaId = map["whatsapp_business_account_id"];
  const accessToken = map["whatsapp_access_token"];
  let onboardingStatus = map["marketing_messages_onboarding_status"] || null;

  if (wabaId && accessToken) {
    const res = await fetch(
      `${WA_BASE}/${wabaId}?fields=marketing_messages_onboarding_status`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    ).catch(() => null);
    if (res?.ok) {
      const json = (await res.json()) as { marketing_messages_onboarding_status?: string };
      if (json.marketing_messages_onboarding_status) {
        onboardingStatus = json.marketing_messages_onboarding_status;
        await prisma.vendorSetting.upsert({
          where: { organizationId_key: { organizationId, key: "marketing_messages_onboarding_status" } },
          create: { organizationId, key: "marketing_messages_onboarding_status", value: onboardingStatus, dataType: "string" },
          update: { value: onboardingStatus },
        });
      }
    }
  }

  return {
    onboardingStatus,
    metaBusinessId: map["meta_business_id"] || null,
    enabled: onboardingStatus === "ONBOARDED",
  };
}

export async function requestMarketingMessagesOnboarding(
  organizationId: string,
): Promise<{ onboardingStatus: string | null; requested: boolean; enabled: boolean }> {
  const current = await getMarketingMessagesOnboardingStatus(organizationId);
  if (current.onboardingStatus === "ONBOARDED") {
    return { onboardingStatus: current.onboardingStatus, requested: false, enabled: true };
  }

  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId, key: { in: ["whatsapp_access_token", "meta_business_id"] } },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const accessToken = map["whatsapp_access_token"];
  const metaBusinessId = map["meta_business_id"];
  if (!accessToken) throw new Error("WhatsApp access token not configured");

  let requested = false;
  if (metaBusinessId && (current.onboardingStatus === "ELIGIBLE" || current.onboardingStatus === null)) {
    const solutionId = process.env["META_SOLUTION_ID"]?.trim();
    const partnerToken = process.env["META_PARTNER_ACCESS_TOKEN"]?.trim() || process.env["WA_PARTNER_ACCESS_TOKEN"]?.trim() || accessToken;
    const res = await fetch(`${WA_BASE}/${metaBusinessId}/onboard_partners_to_mm_lite`, {
      method: "POST",
      headers: { Authorization: `Bearer ${partnerToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(solutionId ? { solution_id: solutionId } : {}),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as WaRawErrorPayload;
      if (errBody.error?.code === 131002 || errBody.error?.error_subcode === 2494003) {
        const mmErr = new Error(
          "Meta rejected MM Lite onboarding (131002 Invalid recipient type): onboard_partners_to_mm_lite requires a Partner Business System User token (set META_PARTNER_ACCESS_TOKEN) or direct Quickstart terms acceptance in Meta App Dashboard -> WhatsApp -> Quickstart. CLOUD_API_FALLBACK stays active automatically.",
        ) as Error & { code?: string };
        mmErr.code = "MM_LITE_PARTNER_TOKEN_REQUIRED";
        throw mmErr;
      }
      throw waErrorFromBody("Marketing Messages onboarding request failed", res.status, errBody, { organizationId });
    }
    requested = true;
  }

  const refreshed = await getMarketingMessagesOnboardingStatus(organizationId);
  return {
    onboardingStatus: refreshed.onboardingStatus,
    requested,
    enabled: refreshed.enabled,
  };
}

export async function getNewDisplayName(
  organizationId: string
): Promise<{ newDisplayName: string | null; nameStatus: string | null }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) throw new Error("WhatsApp not configured");
  const res = await fetch(
    `${WA_BASE}/${phoneNumberId}?fields=new_display_name,name_status`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`getNewDisplayName failed: ${await res.text()}`);
  const d = await res.json() as { new_display_name?: string; name_status?: string };
  return { newDisplayName: d.new_display_name ?? null, nameStatus: d.name_status ?? null };
}

export async function clearPhoneWebhookConfig(
  organizationId: string
): Promise<{ success: boolean }> {
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) throw new Error("WhatsApp not configured");
  const res = await fetch(`${WA_BASE}/${phoneNumberId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ webhook_configuration: { override_callback_uri: "" } }),
  });
  if (!res.ok) throw new Error(`clearPhoneWebhookConfig failed: ${await res.text()}`);
  return { success: true };
}

export async function getAppAccessToken(appId: string, appSecret: string): Promise<{ accessToken: string }> {
  const res = await fetch(
    `${WA_BASE}/oauth/access_token?client_id=${encodeURIComponent(appId)}&client_secret=${encodeURIComponent(appSecret)}&grant_type=client_credentials`
  );
  if (!res.ok) throw new Error(`getAppAccessToken failed: ${await res.text()}`);
  const d = await res.json() as { access_token: string };
  return { accessToken: d.access_token };
}

export async function setTwoStepVerification(
  organizationId: string,
  pinCode: string
): Promise<{ success: boolean; isPinEnabled: boolean }> {
  const pin = pinCode.trim();
  if (!/^\d{6}$/.test(pin)) {
    throw new Error("Two-step verification PIN must be a 6-digit number");
  }
  await maybeRefreshExpiringToken(organizationId);
  const settings = await prisma.vendorSetting.findMany({
    where: { organizationId },
    select: { key: true, value: true },
  });
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const phoneNumberId = map["current_phone_number_id"];
  const accessToken = map["whatsapp_access_token"];
  if (!phoneNumberId || !accessToken) {
    throw new Error("WhatsApp phone number ID or access token not configured");
  }
  // Cloud API sets/updates two-step verification PIN via POST /{phone-number-id} with { pin }.
  const res = await fetch(`${WA_BASE}/${phoneNumberId}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    throw await waError("Two-step verification failed", res, { organizationId });
  }
  const infoRes = await fetch(`${WA_BASE}/${phoneNumberId}?fields=is_pin_enabled`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  }).catch(() => null);
  const infoBody = infoRes?.ok ? ((await infoRes.json().catch(() => ({}))) as { is_pin_enabled?: boolean }) : {};
  const isPinEnabled = infoBody.is_pin_enabled ?? false;
  await Promise.all([
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "wa_register_pin" } },
      create: { organizationId, key: "wa_register_pin", value: pin, dataType: "string" },
      update: { value: pin },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "wa_two_step_pin_set" } },
      create: { organizationId, key: "wa_two_step_pin_set", value: "true", dataType: "string" },
      update: { value: "true" },
    }),
    prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "phone_info_is_pin_enabled" } },
      create: { organizationId, key: "phone_info_is_pin_enabled", value: String(isPinEnabled), dataType: "string" },
      update: { value: String(isPinEnabled) },
    }),
  ]);
  return { success: true, isPinEnabled };
}

// ── Media helpers ─────────────────────────────────────────────────────────────

interface WaMediaUploadResponse {
  id: string;
}

interface WaMediaUrlResponse {
  url: string;
  mime_type: string;
  sha256: string;
  file_size: number;
  id: string;
  messaging_product: string;
}

export async function uploadMedia(
  phoneNumberId: string,
  file: Buffer,
  mimeType: string,
  accessToken: string
): Promise<{ mediaId: string }> {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", new Blob([new Uint8Array(file)], { type: mimeType }), "upload");

  const res = await fetch(`${WA_BASE}/${phoneNumberId}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`WA media upload failed: ${err}`);
  }
  const data = await res.json() as WaMediaUploadResponse;
  return { mediaId: data.id };
}

export async function getMediaUrl(
  mediaId: string,
  accessToken: string
): Promise<{ url: string; mimeType: string }> {
  const res = await fetch(`${WA_BASE}/${mediaId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`WA getMediaUrl failed: ${err}`);
  }
  const data = await res.json() as WaMediaUrlResponse;
  return { url: data.url, mimeType: data.mime_type };
}

export async function downloadMediaBytes(
  url: string,
  accessToken: string
): Promise<Buffer> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`WA media download failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Resumable upload for files >50MB — returns same mediaId shape
export async function uploadResumableMedia(
  phoneNumberId: string,
  file: Buffer,
  mimeType: string,
  accessToken: string
): Promise<{ mediaId: string }> {
  // Step 1: create upload session
  const sessionRes = await fetch(`${WA_BASE}/${phoneNumberId}/uploads`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      file_length: file.byteLength,
      file_type: mimeType,
      messaging_product: "whatsapp",
    }),
  });
  if (!sessionRes.ok) throw new Error(`WA resumable session failed: ${await sessionRes.text()}`);
  const { id: uploadId } = await sessionRes.json() as { id: string };

  // Step 2: upload the file bytes
  const uploadRes = await fetch(`${WA_BASE}/${uploadId}`, {
    method: "POST",
    headers: {
      Authorization: `OAuth ${accessToken}`,
      "Content-Type": mimeType,
      file_offset: "0",
    },
    body: new Uint8Array(file),
  });
  if (!uploadRes.ok) throw new Error(`WA resumable upload failed: ${await uploadRes.text()}`);
  const { h: mediaId } = await uploadRes.json() as { h: string };
  return { mediaId };
}

export async function markAsRead(
  phoneNumberId: string,
  messageId: string,
  accessToken: string
): Promise<void> {
  await fetch(`${WA_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
    }),
  });
  // Fire-and-forget — mark-as-read failures are non-critical
}
