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
  it("defaults to IN unless disabled via org setting or env", () => {
    expect(resolveDefaultDataLocalizationRegion()).toBe("IN");
    expect(resolveDefaultDataLocalizationRegion("SG")).toBe("SG");
    expect(resolveDefaultDataLocalizationRegion("OFF")).toBeNull();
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
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true }) });
    vi.stubGlobal("fetch", fetchFn);

    const res = await configureLocalStorage("org-1", { region: "IN" });
    expect(res).toEqual({ status: "IN_COUNTRY_STORAGE_ENABLED", region: "IN" });
    expect(fetchFn.mock.calls.map((c) => String(c[0]).split("/").pop())).toEqual([
      "pn-1?fields=status,platform_type,is_on_biz_app",
      "deregister",
      "settings",
      "register",
    ]);
    expect(JSON.parse((fetchFn.mock.calls[2]![1] as { body: string }).body)).toEqual({
      storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" },
    });
    expect(JSON.parse((fetchFn.mock.calls[3]![1] as { body: string }).body)).toEqual({
      messaging_product: "whatsapp",
      pin: "654321",
      data_localization_region: "IN",
    });
  });
});
