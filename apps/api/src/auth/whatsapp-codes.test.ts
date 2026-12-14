import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ sendTemplateMessage: vi.fn(), hitLimit: vi.fn() }));
vi.mock("../lib/whatsapp.js", () => ({ sendTemplateMessage: m.sendTemplateMessage }));
vi.mock("./limits.js", () => ({ hitLimit: m.hitLimit }));

import {
  CONVEYS_ORG_NAME,
  DEFAULT_AUTH_TEMPLATE,
  DEFAULT_AUTH_TEMPLATE_LANG,
  resolveConveysSender,
  sendConveysOtp,
  sendWhatsappCode,
  whatsappAuthConfig,
  whatsappDailyCap,
  whatsappDailyCapHit,
  whatsappMinuteCap,
  whatsappSpikeCapHit,
} from "./whatsapp-codes.js";

const prisma = {
  organization: { findUnique: vi.fn(), findFirst: vi.fn() },
  vendorSetting: { findMany: vi.fn() },
};

beforeEach(() => {
  vi.clearAllMocks();
  process.env["AUTH_WHATSAPP_ORG_ID"] = "org_conveys";
  process.env["AUTH_WHATSAPP_TEMPLATE"] = "wbmsg_login_code";
  delete process.env["AUTH_WHATSAPP_TEMPLATE_LANG"];
  prisma.organization.findUnique.mockResolvedValue({ phoneNumberId: "pn1", wabaAccessToken: "tok" });
  prisma.vendorSetting.findMany.mockResolvedValue([]);
  m.sendTemplateMessage.mockResolvedValue({ messageId: "wamid" });
});
afterEach(() => {
  delete process.env["AUTH_WHATSAPP_ORG_ID"];
  delete process.env["AUTH_WHATSAPP_TEMPLATE"];
  delete process.env["AUTH_WHATSAPP_SIGNUP_TEMPLATE"];
  delete process.env["CONVEYS_WABA_ORG_ID"];
  delete process.env["CONVEYS_WA_PHONE_NUMBER_ID"];
  delete process.env["CONVEYS_WA_ACCESS_TOKEN"];
  delete process.env["WA_PHONE_NUMBER_ID"];
  delete process.env["WA_ACCESS_TOKEN"];
});

describe("whatsappAuthConfig", () => {
  it("is null unless both the org id and template name are set", () => {
    expect(whatsappAuthConfig()).toEqual({ orgId: "org_conveys", template: "wbmsg_login_code", language: "en_US" });
    process.env["AUTH_WHATSAPP_TEMPLATE_LANG"] = "en";
    expect(whatsappAuthConfig()?.language).toBe("en");
    delete process.env["AUTH_WHATSAPP_TEMPLATE"];
    expect(whatsappAuthConfig()).toBeNull();
    process.env["AUTH_WHATSAPP_TEMPLATE"] = "x";
    process.env["AUTH_WHATSAPP_ORG_ID"] = " ";
    expect(whatsappAuthConfig()).toBeNull();
  });
});

describe("sendWhatsappCode", () => {
  it("sends the authentication template from the configured org with body + copy-code button", async () => {
    await sendWhatsappCode(prisma as never, "+918779506101", "123456");
    expect(prisma.organization.findUnique).toHaveBeenCalledWith({
      where: { id: "org_conveys" },
      select: { phoneNumberId: true, wabaAccessToken: true },
    });
    expect(m.sendTemplateMessage).toHaveBeenCalledWith("pn1", "918779506101", "wbmsg_login_code", "en_US", [
      { type: "body", parameters: [{ type: "text", text: "123456" }] },
      { type: "button", sub_type: "url", index: 0, parameters: [{ type: "text", text: "123456" }] },
    ], "tok");
  });

  it("throws when disabled, when the org has no WhatsApp number, or for a malformed code", async () => {
    await expect(sendWhatsappCode(prisma as never, "+91", "12345")).rejects.toThrow();
    prisma.organization.findUnique.mockResolvedValue({ phoneNumberId: null, wabaAccessToken: "tok" });
    await expect(sendWhatsappCode(prisma as never, "+918779506101", "123456")).rejects.toThrow("not connected");
    delete process.env["AUTH_WHATSAPP_ORG_ID"];
    await expect(sendWhatsappCode(prisma as never, "+918779506101", "123456")).rejects.toThrow("disabled");
    expect(m.sendTemplateMessage).not.toHaveBeenCalled();
  });

  it("propagates a send failure", async () => {
    m.sendTemplateMessage.mockRejectedValue(new Error("WA template send failed"));
    await expect(sendWhatsappCode(prisma as never, "+918779506101", "123456")).rejects.toThrow("WA template");
  });

  it("falls back to VendorSetting then CONVEYS_WA_* env vars when org columns are incomplete", async () => {
    prisma.organization.findUnique.mockResolvedValueOnce({ phoneNumberId: null, wabaAccessToken: null });
    prisma.vendorSetting.findMany.mockResolvedValueOnce([
      { key: "current_phone_number_id", value: "pn_vs" },
      { key: "whatsapp_access_token", value: "tok_vs" },
    ]);
    await sendWhatsappCode(prisma as never, "+918779506101", "123456");
    expect(m.sendTemplateMessage).toHaveBeenLastCalledWith(
      "pn_vs",
      "918779506101",
      "wbmsg_login_code",
      "en_US",
      expect.any(Array),
      "tok_vs",
    );

    prisma.organization.findUnique.mockResolvedValueOnce({ phoneNumberId: null, wabaAccessToken: null });
    prisma.vendorSetting.findMany.mockResolvedValueOnce([]);
    process.env["CONVEYS_WA_PHONE_NUMBER_ID"] = "pn_env";
    process.env["CONVEYS_WA_ACCESS_TOKEN"] = "tok_env";
    await sendWhatsappCode(prisma as never, "+918779506101", "123456");
    expect(m.sendTemplateMessage).toHaveBeenLastCalledWith(
      "pn_env",
      "918779506101",
      "wbmsg_login_code",
      "en_US",
      expect.any(Array),
      "tok_env",
    );
  });
});

describe("global daily cap", () => {
  afterEach(() => {
    delete process.env["AUTH_WHATSAPP_DAILY_CAP"];
  });

  it("defaults to 500 and reads AUTH_WHATSAPP_DAILY_CAP", () => {
    expect(whatsappDailyCap()).toBe(500);
    process.env["AUTH_WHATSAPP_DAILY_CAP"] = "20";
    expect(whatsappDailyCap()).toBe(20);
    process.env["AUTH_WHATSAPP_DAILY_CAP"] = "junk";
    expect(whatsappDailyCap()).toBe(500);
  });

  it("counts against one Redis key per UTC day", async () => {
    process.env["AUTH_WHATSAPP_DAILY_CAP"] = "7";
    m.hitLimit.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect(await whatsappDailyCapHit(new Date("2026-10-18T23:59:00Z"))).toBe(false);
    expect(await whatsappDailyCapHit(new Date("2026-10-18T23:59:30Z"))).toBe(true);
    expect(m.hitLimit).toHaveBeenCalledWith("auth:wa:daily:2026-10-18", 7, 172800);
  });
});

describe("resolveConveysSender & sendConveysOtp", () => {
  beforeEach(() => {
    delete process.env["AUTH_WHATSAPP_ORG_ID"];
    delete process.env["AUTH_WHATSAPP_TEMPLATE"];
    delete process.env["AUTH_WHATSAPP_SIGNUP_TEMPLATE"];
    delete process.env["CONVEYS_WABA_ORG_ID"];
    delete process.env["CONVEYS_WA_PHONE_NUMBER_ID"];
    delete process.env["CONVEYS_WA_ACCESS_TOKEN"];
    delete process.env["WA_PHONE_NUMBER_ID"];
    delete process.env["WA_ACCESS_TOKEN"];
    prisma.organization.findUnique.mockResolvedValue(null);
    prisma.organization.findFirst.mockResolvedValue(null);
    prisma.vendorSetting.findMany.mockResolvedValue([]);
  });

  it("prefers AUTH_WHATSAPP_ORG_ID and falls back to VendorSetting credentials", async () => {
    process.env["AUTH_WHATSAPP_ORG_ID"] = "org_conveys";
    prisma.organization.findUnique.mockResolvedValueOnce({ id: "org_conveys", phoneNumberId: null, wabaAccessToken: null });
    prisma.vendorSetting.findMany.mockResolvedValueOnce([
      { key: "current_phone_number_id", value: "pn_vs" },
      { key: "whatsapp_access_token", value: "tok_vs" },
    ]);

    const sender = await resolveConveysSender(prisma as never);
    expect(sender).toEqual({
      phoneNumberId: "pn_vs",
      accessToken: "tok_vs",
      template: DEFAULT_AUTH_TEMPLATE,
      language: DEFAULT_AUTH_TEMPLATE_LANG,
    });
  });

  it("falls back to Conveys Information Technology org by name, then WA env vars, else throws", async () => {
    prisma.organization.findFirst.mockResolvedValueOnce({
      id: "org_conveys_named",
      phoneNumberId: "pn_named",
      wabaAccessToken: "tok_named",
    });
    const named = await resolveConveysSender(prisma as never);
    expect(prisma.organization.findFirst).toHaveBeenCalledWith({
      where: { name: CONVEYS_ORG_NAME },
      select: { id: true, phoneNumberId: true, wabaAccessToken: true },
    });
    expect(named.phoneNumberId).toBe("pn_named");

    prisma.organization.findFirst.mockResolvedValueOnce(null);
    process.env["CONVEYS_WA_PHONE_NUMBER_ID"] = "pn_env";
    process.env["CONVEYS_WA_ACCESS_TOKEN"] = "tok_env";
    process.env["AUTH_WHATSAPP_SIGNUP_TEMPLATE"] = "signup_otp_tmpl";
    expect(await resolveConveysSender(prisma as never)).toEqual({
      phoneNumberId: "pn_env",
      accessToken: "tok_env",
      template: "signup_otp_tmpl",
      language: DEFAULT_AUTH_TEMPLATE_LANG,
    });

    delete process.env["CONVEYS_WA_PHONE_NUMBER_ID"];
    delete process.env["CONVEYS_WA_ACCESS_TOKEN"];
    prisma.organization.findFirst.mockResolvedValueOnce(null);
    await expect(resolveConveysSender(prisma as never)).rejects.toThrow("Conveys Meta WhatsApp sender is not connected");
  });

  it("sendConveysOtp sends via Meta Graph API even without AUTH_WHATSAPP_TEMPLATE set", async () => {
    process.env["WA_PHONE_NUMBER_ID"] = "pn_wa";
    process.env["WA_ACCESS_TOKEN"] = "tok_wa";
    await sendConveysOtp(prisma as never, "+918779506101", "654321", "signup_phone");
    expect(m.sendTemplateMessage).toHaveBeenCalledWith(
      "pn_wa",
      "918779506101",
      DEFAULT_AUTH_TEMPLATE,
      DEFAULT_AUTH_TEMPLATE_LANG,
      [
        { type: "body", parameters: [{ type: "text", text: "654321" }] },
        { type: "button", sub_type: "url", index: 0, parameters: [{ type: "text", text: "654321" }] },
      ],
      "tok_wa",
    );
    await expect(sendConveysOtp(prisma as never, "+91", "12345")).rejects.toThrow("Invalid code or number");
  });
});

describe("global per-minute spike breaker", () => {
  afterEach(() => {
    delete process.env["AUTH_WHATSAPP_MINUTE_CAP"];
  });

  it("defaults to 30 and reads AUTH_WHATSAPP_MINUTE_CAP", async () => {
    expect(whatsappMinuteCap()).toBe(30);
    process.env["AUTH_WHATSAPP_MINUTE_CAP"] = "12";
    expect(whatsappMinuteCap()).toBe(12);
    m.hitLimit.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const ts = new Date("2026-10-18T12:05:10Z");
    const bucket = Math.floor(ts.getTime() / 60_000);
    expect(await whatsappSpikeCapHit(ts)).toBe(false);
    expect(await whatsappSpikeCapHit(ts)).toBe(true);
    expect(m.hitLimit).toHaveBeenCalledWith(`auth:wa:spike:${bucket}`, 12, 120);
  });
});
