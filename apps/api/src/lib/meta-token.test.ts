import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  organization: { findFirst: vi.fn() },
  vendorSetting: { upsert: vi.fn() },
}));
vi.mock("./prisma.js", () => ({ prisma: mockPrisma }));

import {
  clearTokenAuthFailure,
  exchangeShortLivedToken,
  extractMetaAuthReason,
  inspectMetaToken,
  isMetaTokenAuthError,
  recordTokenAuthFailure,
  upgradeAndDescribeToken,
} from "./meta-token.js";

describe("meta-token lifecycle helpers", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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
});
