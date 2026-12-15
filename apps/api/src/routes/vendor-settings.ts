import type { FastifyPluginAsync } from "fastify";
import { syncPhoneNumbers, getMarketingMessagesOnboardingStatus, requestMarketingMessagesOnboarding } from "../lib/whatsapp.js";
import { prisma } from "../lib/prisma.js";
import { storeTrainingEmbeddings } from "../lib/ai-rag.js";
import { canAccess, canAccessSub } from "../lib/permissions.js";
import { normalizeFullPhone } from "../lib/phone-normalize.js";

interface SettingEntry {
  key: string;
  value: string;
  dataType?: string;
}

/**
 * Keys (lower-cased prefixes) tenants may neither read nor write here.
 * plan_*: platform-controlled, see lib/plan-limits.ts.
 * role_permissions_*: RBAC config, managed only through /roles. Writable here it would let
 * any settings_access user rewrite their own role's permissions (privilege escalation).
 */
const PLATFORM_CONTROLLED_PREFIXES = ["plan_feature_", "plan_limit_", "role_permissions_"] as const;
const PLATFORM_WRITE_BLOCKED_PREFIXES = [...PLATFORM_CONTROLLED_PREFIXES, "data_localization_", "wa_register_", "wa_two_step_"] as const;

/**
 * The only keys a whatsappAdmin may read: what Settings → WhatsApp Account displays
 * (VendorSettings type in apps/web/app/(dashboard)/settings/whatsapp-account/page.tsx).
 */
const WABA_SETTING_KEYS: ReadonlySet<string> = new Set([
  "whatsapp_business_account_id", "current_phone_number_number", "current_phone_number_id",
  "facebook_app_id", "facebook_page_id", "instagram_account_id", "meta_business_id", "webhook_verified_at",
  "phone_info_messaging_limit_tier", "phone_info_status", "phone_info_quality_rating", "phone_info_is_on_biz_app",
  "phone_info_is_pin_enabled", "wa_two_step_pin_set", "phone_info_last_onboarded_time", "phone_info_synced_at",
  "waba_business_verification_status", "waba_account_review_status",
  "business_profile_about", "business_profile_address", "business_profile_email", "business_profile_description",
  "business_profile_picture_url", "business_profile_vertical", "business_profile_websites", "business_profile_synced_at",
  "meta_health_status", "meta_health_checked_at", "display_name", "display_name_status",
  "new_display_name", "new_display_name_status", "marketing_messages_enabled",
  "marketing_messages_onboarding_status", "data_localization_status", "data_localization_region",
  "whatsapp_access_token_expired", "whatsapp_token_type", "whatsapp_token_expires_at", "whatsapp_token_error",
]);

/** Never sent to any client: the Meta access token stays server-side. */
const SECRET_KEYS: ReadonlySet<string> = new Set(["whatsapp_access_token"]);

/**
 * WABA-owned keys (written by the WhatsApp account flows). Reading or writing them here needs
 * settings_whatsapp, the same gate as /whatsapp-account/* (docs/prd-whatsapp-admin-role.md G2).
 */
const WABA_OWNED_KEYS: ReadonlySet<string> = new Set([
  ...WABA_SETTING_KEYS, ...SECRET_KEYS,
  "whatsapp_access_token_expired", "whatsapp_phone_numbers_data", "facebook_page_ids", "instagram_account_ids",
  "marketing_messages_onboarding_status", "template_analytics_status", "verification_document_url",
  "data_localization_status", "data_localization_region", "wa_two_step_pin_set",
]);
const WABA_OWNED_PREFIXES = ["wa_register_"] as const;

function isWabaOwnedKey(key: string): boolean {
  const k = key.trim().toLowerCase();
  return WABA_OWNED_KEYS.has(k) || WABA_OWNED_PREFIXES.some((p) => k.startsWith(p));
}

const WHATSAPP_ADMIN_READ_ONLY = { error: { code: "FORBIDDEN", message: "This role cannot change organization settings" } };

function castSetting(value: string | null, dataType: string): unknown {
  if (value === null || value === "") return null;
  switch (dataType) {
    case "boolean": return value === "true" || value === "1";
    case "integer": return parseInt(value, 10);
    case "float": return parseFloat(value);
    case "json": try { return JSON.parse(value); } catch { return value; }
    default: return value;
  }
}

async function runSettingsSideEffects(organizationId: string, settings: SettingEntry[]): Promise<void> {
  const keyMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  // whatsapp_access_token saved → clear expired flag & stale error
  if ("whatsapp_access_token" in keyMap) {
    await Promise.all([
      prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "whatsapp_access_token_expired" } },
        create: { organizationId, key: "whatsapp_access_token_expired", value: "0", dataType: "boolean" },
        update: { value: "0" },
      }),
      prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "whatsapp_token_error" } },
        create: { organizationId, key: "whatsapp_token_error", value: "", dataType: "string" },
        update: { value: "" },
      }),
    ]);
  }

  // whatsapp_business_account_id saved → re-sync phone numbers
  if ("whatsapp_business_account_id" in keyMap && keyMap["whatsapp_business_account_id"]) {
    await syncPhoneNumbers(organizationId);
  }

  // test_recipient_contact saved → auto-create contact if not found
  if ("test_recipient_contact" in keyMap && keyMap["test_recipient_contact"]) {
    const phone = keyMap["test_recipient_contact"]!;
    const normalizedPhone = normalizeFullPhone(phone) ?? phone;
    const existing = await prisma.contact.findFirst({
      where: { organizationId, phoneNumber: normalizedPhone, deletedAt: null },
    });
    if (!existing) {
      await prisma.contact.create({
        data: { organizationId, phoneNumber: normalizedPhone, name: "Test Contact" },
      });
    }
  }

  // GAP-S27/S67: open_ai_input_training_data saved → re-generate RAG embeddings
  if ("open_ai_input_training_data" in keyMap && keyMap["open_ai_input_training_data"] && process.env["OPENAI_API_KEY"]) {
    await storeTrainingEmbeddings(organizationId, keyMap["open_ai_input_training_data"]!);
  }
}

export const vendorSettingsRouter: FastifyPluginAsync = async (fastify) => {
  // Section gate (Phase 2 / D15): all vendor-settings routes require settings_access.
  fastify.addHook("preHandler", async (request, reply) => {
    const { role, permissions } = request.auth;
    if (!canAccess(role, permissions, "settings_access")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
    }
  });

  fastify.get("/vendor-settings", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    const canSeeWaba = canAccessSub(role, permissions, "settings_access", "settings_whatsapp");
    const rows = await fastify.prisma.vendorSetting.findMany({
      where: { organizationId },
    });
    const data: Record<string, unknown> = {};
    for (const row of rows) {
      // Plan gates are platform-controlled: tenants neither write (PUT refuses) nor read them.
      if (PLATFORM_CONTROLLED_PREFIXES.some((p) => row.key.trim().toLowerCase().startsWith(p))) continue;
      if (SECRET_KEYS.has(row.key.trim().toLowerCase())) continue;
      if (!canSeeWaba && isWabaOwnedKey(row.key)) continue;
      if (role === "whatsappAdmin" && !WABA_SETTING_KEYS.has(row.key)) continue;
      data[row.key] = castSetting(row.value, row.dataType);
    }
    return reply.send({ data });
  });

  fastify.put<{ Body: { settings: SettingEntry[] } }>(
    "/vendor-settings",
    async (request, reply) => {
      const { organizationId, role, permissions } = request.auth;
      // GAP-S04: settings_access permission required to modify org-level settings
      if (!canAccess(role, permissions, "settings_access")) {
        return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
      }
      if (role === "whatsappAdmin") return reply.status(403).send(WHATSAPP_ADMIN_READ_ONLY);
      const { settings } = request.body ?? {};
      if (
        !Array.isArray(settings) ||
        settings.some((s) => typeof s !== "object" || s === null || typeof s.key !== "string" || s.key.trim() === "")
      ) {
        return reply.status(400).send({ error: { code: "INVALID_BODY", message: "settings must be a list of { key, value } entries" } });
      }
      // Plan switches and limits are platform-controlled. Never let a tenant (even an admin) write them here,
      // or they could grant themselves plan features (e.g. api_access) or lift plan limits.
      if (
        !canAccessSub(role, permissions, "settings_access", "settings_whatsapp") &&
        settings.some((s) => isWabaOwnedKey(s.key))
      ) {
        return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_whatsapp permission required to change WhatsApp account settings" } });
      }
      const blocked = settings.filter((s) => PLATFORM_WRITE_BLOCKED_PREFIXES.some((p) => s.key.trim().toLowerCase().startsWith(p)));
      if (blocked.length > 0) {
        return reply.status(400).send({
          error: { code: "FORBIDDEN_KEY", message: "These settings are managed by the platform and cannot be changed here" },
        });
      }
      await Promise.all(
        settings.map((s) =>
          fastify.prisma.vendorSetting.upsert({
            where: { organizationId_key: { organizationId, key: s.key } },
            create: { organizationId, key: s.key, value: s.value, dataType: s.dataType ?? "string" },
            update: { value: s.value, dataType: s.dataType ?? "string" },
          })
        )
      );

      // GAP-S67: side effects for specific setting keys
      void runSettingsSideEffects(organizationId, settings).catch(() => {/* non-critical */});

      return reply.send({ success: true });
    }
  );

  fastify.put("/vendor-settings/sound-notification", async (request, reply) => {
    const { organizationId, role } = request.auth;
    if (role === "whatsappAdmin") return reply.status(403).send(WHATSAPP_ADMIN_READ_ONLY);
    const body = request.body as { disabled: boolean };
    await fastify.prisma.vendorSetting.upsert({
      where: { organizationId_key: { organizationId, key: "is_disabled_message_sound_notification" } },
      create: { organizationId, key: "is_disabled_message_sound_notification", value: String(body.disabled), dataType: "boolean" },
      update: { value: String(body.disabled) },
    });
    return reply.send({ success: true });
  });

  // ── Marketing messages onboarding (MM Lite / Marketing Messages API) ───
  fastify.post("/vendor-settings/marketing-messages/enable", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_whatsapp permission required" } });
    }
    try {
      const result = await requestMarketingMessagesOnboarding(organizationId);
      await fastify.prisma.vendorSetting.upsert({
        where: { organizationId_key: { organizationId, key: "marketing_messages_enabled" } },
        create: { organizationId, key: "marketing_messages_enabled", value: String(result.enabled), dataType: "boolean" },
        update: { value: String(result.enabled) },
      });
      return reply.send({ data: { ...result, routingMode: "CLOUD_API_FALLBACK" } });
    } catch (err) {
      const code = (err as { code?: string }).code ?? "META_API_ERROR";
      const msg = err instanceof Error ? err.message : "Meta API error";
      return reply.status(400).send({ error: { code, message: msg } });
    }
  });

  // ── Marketing messages onboarding status ─────────────────────────────────
  fastify.get("/vendor-settings/marketing-messages/status", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    if (!canAccessSub(role, permissions, "settings_access", "settings_whatsapp")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_whatsapp permission required" } });
    }
    const rows = await fastify.prisma.vendorSetting.findMany({
      where: {
        organizationId,
        key: { in: ["marketing_messages_enabled", "marketing_messages_onboarding_status", "meta_business_id"] },
      },
      select: { key: true, value: true },
    });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const onboardingStatus = map["marketing_messages_onboarding_status"] || null;
    const enabled = onboardingStatus ? onboardingStatus === "ONBOARDED" : map["marketing_messages_enabled"] === "true";
    return reply.send({
      data: {
        enabled,
        onboardingStatus,
        metaBusinessId: map["meta_business_id"] || null,
        routingMode: "CLOUD_API_FALLBACK",
      },
    });
  });

  // Helper kept referenced for quick live refresh if UI queries status with ?refresh=1
  void getMarketingMessagesOnboardingStatus;
};
