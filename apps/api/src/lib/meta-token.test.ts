import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, mockSendMail } = vi.hoisted(() => ({
  mockPrisma: {
    organization: { findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    vendorSetting: { findMany: vi.fn(), findFirst: vi.fn(), upsert: vi.fn() },
  },
  mockSendMail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("./prisma.js", () => ({ prisma: mockPrisma }));
vi.mock("./mail.js", () => ({ sendMail: mockSendMail }));

import {
  clearTokenAuthFailure,
  exchangeShortLivedToken,
  extractMetaAuthReason,
  inspectMetaToken,
  isMetaTokenAuthError,
  maybeRefreshExpiringToken,
  recordTokenAuthFailure,
  resetTokenRefreshCacheForTests,
  upgradeAndDescribeToken,
} from "./meta-token.js";

import { resetAlertCooldownsForTests } from "./team-alert.js";

describe("meta-token lifecycle helpers", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    resetTokenRefreshCacheForTests();
    resetAlertCooldownsForTests();
    mockPrisma.vendorSetting.findFirst.mockResolvedValue(null);
    mockPrisma.organization.findUnique.mockResolvedValue({ name: "Acme", phone: null });
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    delete process.env["META_APP_ID"];
    delete process.env["META_APP_SECRET"];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env["META_APP_ID"];
    delete process.env["META_APP_SECRET"];
  });

  it("detects HTTP 401 and Graph code 190 as token auth errors", () => {
    expect(isMetaTokenAuthError(401, null)).toBe(true);
    expect(isMetaTokenAuthError(400, 190)).toBe(true);
    expect(isMetaTokenAuthError(400, 131030)).toBe(false);
    expect(isMetaTokenAuthError(200, null)).toBe(false);
  });

  it("redacts phone numbers when extracting Meta error reasons", () => {
    const reason = extractMetaAuthReason(401, {
      error: { code: 190, error_subcode: 463, message: "Session expired for +918779506101" },
    });
    expect(reason).toContain("190");
    expect(reason).toContain("[redacted]");
    expect(reason).not.toContain("8779506101");
  });

  it("inspects never-expiring System User tokens and expiring User tokens", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { type: "SYSTEM_USER", expires_at: 0, is_valid: true } }),
    });
    expect(await inspectMetaToken("tok", "app", "sec")).toEqual({
      type: "SYSTEM_USER",
      neverExpires: true,
      expiresAt: null,
      isValid: true,
      errorCode: null,
      errorSubcode: null,
      errorMessage: null,
    });

    const futureSec = Math.floor(Date.UTC(2027, 1, 1) / 1000);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          type: "USER",
          expires_at: futureSec,
          is_valid: false,
          error: { code: 190, subcode: 467, message: "The user logged out" },
        },
      }),
    });
    const exp = await inspectMetaToken("tok", "app", "sec");
    expect(exp).toMatchObject({
      type: "USER",
      neverExpires: false,
      isValid: false,
      errorCode: 190,
      errorSubcode: 467,
      errorMessage: "The user logged out",
    });
    expect(exp?.expiresAt?.toISOString()).toBe(new Date(futureSec * 1000).toISOString());
  });

  it("upgrades short-lived tokens (<45d) via fb_exchange_token and leaves long-lived/system tokens untouched", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "long-tok", expires_in: 5_184_000 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { type: "USER", expires_at: 1_800_000_000, is_valid: true } }),
      });

    const upgraded = await upgradeAndDescribeToken({
      accessToken: "short-tok",
      expiresIn: 3600,
      appId: "app",
      appSecret: "sec",
    });
    expect(upgraded.accessToken).toBe("long-tok");
    expect(upgraded.exchanged).toBe(true);
    expect(upgraded.tokenType).toBe("USER");
    expect(upgraded.expiresAtValue).toBe(new Date(1_800_000_000 * 1000).toISOString());
    expect(fetchMock.mock.calls[0][0]).toContain("grant_type=fb_exchange_token");

    fetchMock.mockClear();
    const skipped = await upgradeAndDescribeToken({
      accessToken: "sys-tok",
      expiresIn: null,
      appId: "app",
      appSecret: "sec",
      skipDebug: true,
    });
    expect(skipped).toEqual({
      accessToken: "sys-tok",
      exchanged: false,
      tokenType: null,
      expiresAtValue: "",
    });
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    expect(await exchangeShortLivedToken("tok", "app", "sec")).toEqual({
      accessToken: "tok",
      expiresIn: null,
      exchanged: false,
    });
  });

  it("marks org token expired on 401/190 by phoneNumberId and clears on reconnect", async () => {
    mockPrisma.organization.findFirst.mockResolvedValueOnce({ id: "org-9" });
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});

    await recordTokenAuthFailure({ phoneNumberId: "pn-9" }, "190: Session expired for +918779506101");
    expect(mockPrisma.organization.findFirst).toHaveBeenCalledWith({
      where: { phoneNumberId: "pn-9" },
      select: { id: true },
    });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-9", key: "whatsapp_access_token_expired" } },
        create: expect.objectContaining({ value: "1", dataType: "boolean" }),
        update: { value: "1" },
      }),
    );
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-9", key: "whatsapp_token_error" } },
        create: expect.objectContaining({ value: "190: Session expired for [redacted]" }),
      }),
    );

    await clearTokenAuthFailure("org-9", { tokenType: "SYSTEM_USER", expiresAtValue: "never" });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-9", key: "whatsapp_access_token_expired" } },
        update: { value: "0" },
      }),
    );
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-9", key: "whatsapp_token_expires_at" } },
        create: expect.objectContaining({ value: "never" }),
      }),
    );
  });

  it("proactively renews an active 60-day token within 20 days of expiry on request check and persists it", async () => {
    process.env["META_APP_ID"] = "app";
    process.env["META_APP_SECRET"] = "sec";
    const soonIso = new Date(Date.now() + 5 * 86_400 * 1000).toISOString();
    const extendedDate = new Date(Date.now() + 60 * 86_400 * 1000);
    mockPrisma.vendorSetting.findMany.mockResolvedValueOnce([
      { key: "whatsapp_access_token", value: "old-60d-tok" },
      { key: "whatsapp_access_token_expired", value: "0" },
      { key: "whatsapp_token_expires_at", value: soonIso },
      { key: "whatsapp_token_type", value: "USER" },
    ]);
    mockPrisma.organization.update.mockResolvedValue({});
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "renewed-60d-tok", expires_in: 5_184_000 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: { type: "USER", expires_at: Math.floor(extendedDate.getTime() / 1000), is_valid: true },
        }),
      });

    const out = await maybeRefreshExpiringToken("org-exp", "old-60d-tok");
    expect(out).toBe("renewed-60d-tok");
    expect(mockPrisma.organization.update).toHaveBeenCalledWith({
      where: { id: "org-exp" },
      data: { wabaAccessToken: "renewed-60d-tok" },
    });
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-exp", key: "whatsapp_access_token" } },
        update: { value: "renewed-60d-tok" },
      }),
    );

    // Within 6h cooldown: second call does not hit Meta or DB again
    fetchMock.mockClear();
    mockPrisma.vendorSetting.findMany.mockClear();
    expect(await maybeRefreshExpiringToken("org-exp", "renewed-60d-tok")).toBe("renewed-60d-tok");
    expect(mockPrisma.vendorSetting.findMany).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("backfills dead pre-existing tokens via debug_token as expired without looping", async () => {
    process.env["META_APP_ID"] = "app";
    process.env["META_APP_SECRET"] = "sec";
    mockPrisma.vendorSetting.findMany.mockResolvedValueOnce([
      { key: "whatsapp_access_token", value: "dead-tok" },
    ]);
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: { type: "USER", expires_at: 1_700_000_000, is_valid: false, error: { code: 190, subcode: 463, message: "Session expired" } },
      }),
    });

    const out = await maybeRefreshExpiringToken("org-dead", "dead-tok");
    expect(out).toBe("dead-tok");
    expect(mockPrisma.vendorSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_key: { organizationId: "org-dead", key: "whatsapp_access_token_expired" } },
        update: { value: "1" },
      }),
    );
  });

  it("emails Conveys once when transitioning an active token to expired", async () => {
    mockPrisma.vendorSetting.findFirst.mockResolvedValueOnce({ value: "0" });
    mockPrisma.vendorSetting.upsert.mockResolvedValue({});
    await recordTokenAuthFailure({ organizationId: "org-tok-1", wabaId: "waba-1" }, "Session invalidated (190)");
    await recordTokenAuthFailure({ organizationId: "org-tok-1", wabaId: "waba-1" }, "Session invalidated (190)");
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "info@conveys.in",
          subject: "[Meta Token Expired] Acme",
        }),
      );
    });
  });
});
