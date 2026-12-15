import { describe, it, expect, vi, afterEach } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  vendorSetting: { findMany: vi.fn(), upsert: vi.fn() },
}));
vi.mock("./prisma.js", () => ({ prisma: mockPrisma }));
vi.mock("./register-phone-enqueue.js", () => ({ onPhoneStatusPending: vi.fn() }));

import {
  sendTextMessage,
  sendLocationMessage,
  sendMarketingTemplateMessage,
  resolveDefaultDataLocalizationRegion,
  configureLocalStorage,
  setTwoStepVerification,
  syncAllMetaData,
  WaApiError,
} from "./whatsapp.js";

afterEach(() => { vi.unstubAllGlobals(); });

function stubFetch(status: number, json: unknown) {
  const fn = vi.fn().mockResolvedValue({ ok: status < 400, status, json: async () => json });
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("WaApiError", () => {
  it("send failures carry the Meta error code but keep the old message format", async () => {
    stubFetch(400, { error: { code: 131047, error_subcode: 2494, message: "Re-engagement" } });
    const err = await sendTextMessage("pn", "919999999999", "hi", "tok").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WaApiError);
    expect((err as WaApiError).metaCode).toBe(131047);
    expect((err as WaApiError).metaSubcode).toBe(2494);
    expect((err as Error).message.startsWith("WA send failed: ")).toBe(true);
  });

  it("tolerates a non-JSON error body", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new Error("bad json"); } }));
    const err = await sendTextMessage("pn", "1", "x", "tok").catch((e: unknown) => e);
    expect((err as WaApiError).metaCode).toBeNull();
    expect((err as WaApiError).metaError).toBeNull();
  });

  it("carries the normalized Meta error object", async () => {
    stubFetch(400, { error: { code: 131047, error_subcode: 2494, message: "Re-engagement", type: "OAuthException", error_data: { details: "24h window" }, fbtrace_id: "x" } });
    const err = await sendTextMessage("pn", "919999999999", "hi", "tok").catch((e: unknown) => e);
    expect((err as WaApiError).metaError).toEqual({ code: 131047, subcode: 2494, title: null, message: "Re-engagement", details: "24h window", href: null });
  });
});

describe("sendLocationMessage", () => {
  it("posts a Meta location message", async () => {
    const fetchFn = stubFetch(200, { messages: [{ id: "wamid.1" }] });
    const r = await sendLocationMessage("pn", "919999999999", { latitude: "12.9", longitude: "77.6", name: "HQ", address: "MG Road" }, "tok");
    expect(r.messageId).toBe("wamid.1");
    const body = JSON.parse((fetchFn.mock.calls[0]![1] as { body: string }).body) as Record<string, unknown>;
    expect(body).toMatchObject({ messaging_product: "whatsapp", to: "919999999999", type: "location", location: { latitude: 12.9, longitude: 77.6, name: "HQ", address: "MG Road" } });
  });
});

describe("sendMarketingTemplateMessage (MM Lite)", () => {
  it("posts to /marketing_messages with CLOUD_API_FALLBACK and clamped time_to_live", async () => {
    const fetchFn = stubFetch(200, { messages: [{ id: "wamid.mm1" }] });
    const r = await sendMarketingTemplateMessage("pn", "919999999999", "promo", "en_US", [], "tok", {
      ttlSeconds: 86_400,
    });
    expect(r.messageId).toBe("wamid.mm1");
    expect(fetchFn.mock.calls[0]![0]).toContain("/pn/marketing_messages");
    const body = JSON.parse((fetchFn.mock.calls[0]![1] as { body: string }).body) as Record<string, unknown>;
    expect(body).toMatchObject({
      messaging_product: "whatsapp",
      type: "template",
      product_policy: "CLOUD_API_FALLBACK",
      time_to_live: 86_400,
    });
  });

  it("throws WaApiError with normalized metaError on failure", async () => {
    stubFetch(400, { error: { code: 131049, title: "Healthy ecosystem", message: "Blocked" } });
    const err = await sendMarketingTemplateMessage("pn", "919999999999", "promo", "en_US", [], "tok").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WaApiError);
    expect((err as WaApiError).metaCode).toBe(131049);
  });
});

describe("India Local Storage (data_localization_region)", () => {
  it("always defaults to IN for all users", () => {
    expect(resolveDefaultDataLocalizationRegion()).toBe("IN");
  });

  it("skips deregistration when IN local storage is already enabled at Meta", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "current_phone_number_id", value: "pn-1" },
      { key: "whatsapp_access_token", value: "tok" },
    ]);
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});

    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "CONNECTED", platform_type: "CLOUD_API" }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" } }) });
    vi.stubGlobal("fetch", fetchFn);

    const res = await configureLocalStorage("org-1", { region: "IN" });
    expect(res).toEqual({ status: "IN_COUNTRY_STORAGE_ENABLED", region: "IN", alreadyEnabled: true });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("deregisters, applies IN storage_configuration, and re-registers an already-connected number", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "current_phone_number_id", value: "pn-1" },
      { key: "whatsapp_access_token", value: "tok" },
      { key: "whatsapp_token_type", value: "SYSTEM_USER" },
      { key: "wa_register_pin", value: "654321" },
    ]);
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});

    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "CONNECTED", platform_type: "CLOUD_API" }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) });
    vi.stubGlobal("fetch", fetchFn);

    const res = await configureLocalStorage("org-1", { region: "IN" });
    expect(res).toEqual({ status: "IN_COUNTRY_STORAGE_ENABLED", region: "IN" });
    expect(fetchFn.mock.calls.map((c) => String(c[0]).split("/").pop())).toEqual([
      "pn-1?fields=status,platform_type,is_on_biz_app",
      "settings",
      "deregister",
      "settings",
      "register",
    ]);
    expect(JSON.parse((fetchFn.mock.calls[3]![1] as { body: string }).body)).toEqual({
      storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" },
    });
    expect(JSON.parse((fetchFn.mock.calls[4]![1] as { body: string }).body)).toEqual({
      messaging_product: "whatsapp",
      pin: "654321",
    });
  });

  it("rejects Coexistence numbers upfront with COEXISTENCE_UNSUPPORTED", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "current_phone_number_id", value: "pn-1" },
      { key: "whatsapp_access_token", value: "tok" },
      { key: "whatsapp_token_type", value: "SYSTEM_USER" },
    ]);
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: true }) })
        .mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({}) }),
    );
    await expect(configureLocalStorage("org-1", { region: "IN", pin: "123456" })).rejects.toMatchObject({
      code: "COEXISTENCE_UNSUPPORTED",
    });
  });

  it("maps Meta shared-account / partner-dependency /deregister errors to PARTNER_DEPENDENCY", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "current_phone_number_id", value: "pn-1" },
      { key: "whatsapp_access_token", value: "tok" },
      { key: "whatsapp_token_type", value: "SYSTEM_USER" },
      { key: "wa_register_pin", value: "123456" },
    ]);
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: false }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }) })
        .mockResolvedValueOnce({
          ok: false,
          status: 400,
          json: async () => ({
            error: {
              message: "This phone number has shared account or integration dependencies. Disconnect the partner integration instead of deregistering the phone number.",
              type: "OAuthException",
              code: 200,
            },
          }),
        }),
    );
    await expect(configureLocalStorage("org-1", { region: "IN" })).rejects.toMatchObject({
      code: "PARTNER_DEPENDENCY",
    });
  });
});

describe("Marketing Messages onboarding error clarity", () => {
  it("uses META_PARTNER_ACCESS_TOKEN when set and explains 131002 Invalid recipient type", async () => {
    const prev = process.env["META_PARTNER_ACCESS_TOKEN"];
    process.env["META_PARTNER_ACCESS_TOKEN"] = "partner-sys-tok";
    try {
      mockPrisma.vendorSetting.findMany.mockResolvedValue([
        { key: "marketing_messages_onboarding_status", value: "ELIGIBLE" },
        { key: "meta_business_id", value: "bm-client-1" },
        { key: "whatsapp_business_account_id", value: "waba-1" },
        { key: "whatsapp_access_token", value: "client-tok" },
      ]);
      mockPrisma.vendorSetting.upsert.mockResolvedValue({});
      const fetchFn = vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ marketing_messages_onboarding_status: "ELIGIBLE" }) })
        .mockResolvedValueOnce({
          ok: false,
          status: 400,
          json: async () => ({ error: { message: "Invalid recipient type", code: 131002, error_subcode: 2494003 } }),
        });
      vi.stubGlobal("fetch", fetchFn);
      const { requestMarketingMessagesOnboarding } = await import("./whatsapp.js");
      await expect(requestMarketingMessagesOnboarding("org-1")).rejects.toMatchObject({
        code: "MM_LITE_PARTNER_TOKEN_REQUIRED",
      });
      expect((fetchFn.mock.calls[1]![1] as { headers: Record<string, string> }).headers["Authorization"]).toBe("Bearer partner-sys-tok");
    } finally {
      if (prev === undefined) delete process.env["META_PARTNER_ACCESS_TOKEN"];
      else process.env["META_PARTNER_ACCESS_TOKEN"] = prev;
    }
  });
});

describe("Two-Step Verification PIN", () => {
  it("posts { pin } to /{phoneNumberId} (Cloud API endpoint) and saves wa_two_step_pin_set", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "current_phone_number_id", value: "pn-1" },
      { key: "whatsapp_access_token", value: "tok" },
    ]);
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});

    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ is_pin_enabled: false }) });
    vi.stubGlobal("fetch", fetchFn);

    const res = await setTwoStepVerification("org-1", "123456");
    expect(res).toEqual({ success: true, isPinEnabled: false });
    expect(fetchFn.mock.calls[0]![0]).toMatch(/\/v25\.0\/pn-1$/);
    expect(JSON.parse((fetchFn.mock.calls[0]![1] as { body: string }).body)).toEqual({ pin: "123456" });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId_key: { organizationId: "org-1", key: "wa_two_step_pin_set" } } }),
    );
  });

  it("rejects non-6-digit PINs before calling Meta", async () => {
    const fetchFn = vi.fn();
    vi.stubGlobal("fetch", fetchFn);
    await expect(setTwoStepVerification("org-1", "123")).rejects.toThrow("6-digit");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("syncAllMetaData auto-enables 2-Step PIN on connected non-SMB numbers when is_pin_enabled=false and no PIN is stored", async () => {
    mockPrisma.vendorSetting.findMany.mockResolvedValue([
      { key: "current_phone_number_id", value: "pn-1" },
      { key: "whatsapp_business_account_id", value: "waba-1" },
      { key: "whatsapp_access_token", value: "tok" },
    ]);
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});

    const fetchFn = vi.fn(async (url: string, init?: { method?: string }) => {
      const u = String(url);
      if (init?.method === "POST" && u.endsWith("/pn-1")) {
        return { ok: true, status: 200, json: async () => ({ success: true }) };
      }
      if (u.includes("is_pin_enabled")) {
        return { ok: true, status: 200, json: async () => ({ status: "CONNECTED", is_on_biz_app: false, is_pin_enabled: false }) };
      }
      if (u.includes("whatsapp_business_profile")) return { ok: true, status: 200, json: async () => ({ data: [] }) };
      if (u.includes("health_status")) return { ok: true, status: 200, json: async () => ({}) };
      if (u.includes("verified_name")) return { ok: true, status: 200, json: async () => ({}) };
      if (u.includes("marketing_messages_onboarding_status")) return { ok: true, status: 200, json: async () => ({}) };
      if (u.endsWith("/settings")) return { ok: true, status: 200, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchFn);

    await syncAllMetaData("org-1");
    const postPinCall = fetchFn.mock.calls.find(([u, init]) => String(u).endsWith("/pn-1") && (init as { method?: string } | undefined)?.method === "POST");
    expect(postPinCall).toBeDefined();
    expect(JSON.parse((postPinCall![1] as { body: string }).body)).toEqual({ pin: "123456" });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-1", key: "wa_two_step_pin_set" } },
        create: expect.objectContaining({ value: "true" }),
      }),
    );
  });
});
