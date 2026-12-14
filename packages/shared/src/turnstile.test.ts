import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isHoneypotTriggered, verifyTurnstileDetailed, verifyTurnstileToken } from "./turnstile.js";

describe("isHoneypotTriggered", () => {
  it("flags only non-empty strings", () => {
    expect(isHoneypotTriggered(undefined)).toBe(false);
    expect(isHoneypotTriggered(null)).toBe(false);
    expect(isHoneypotTriggered("")).toBe(false);
    expect(isHoneypotTriggered("   ")).toBe(false);
    expect(isHoneypotTriggered(123)).toBe(false);
    expect(isHoneypotTriggered("spam-bot")).toBe(true);
    expect(isHoneypotTriggered(" x ")).toBe(true);
  });
});

describe("verifyTurnstileToken", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env["TURNSTILE_SECRET_KEY"];
  });

  it("allows requests when no secret is configured (dev/test mode)", async () => {
    delete process.env["TURNSTILE_SECRET_KEY"];
    expect(await verifyTurnstileToken(undefined, "1.2.3.4")).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects empty or non-string tokens when secret is set", async () => {
    process.env["TURNSTILE_SECRET_KEY"] = "sec_test";
    expect(await verifyTurnstileToken(undefined)).toBe(false);
    expect(await verifyTurnstileToken("")).toBe(false);
    expect(await verifyTurnstileToken(123)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("verifies token + remoteip via siteverify and handles HTTP/network errors fail-closed", async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    expect(await verifyTurnstileToken("tok_good", "9.9.9.9", "sec_arg")).toBe(true);
    const body = new URLSearchParams(fetchMock.mock.calls[0][1].body as string);
    expect(body.get("secret")).toBe("sec_arg");
    expect(body.get("response")).toBe("tok_good");
    expect(body.get("remoteip")).toBe("9.9.9.9");

    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: false }) });
    expect(await verifyTurnstileToken("tok_bad", undefined, "sec_arg")).toBe(false);

    fetchMock.mockResolvedValueOnce({ ok: false, status: 502, json: async () => ({ success: true }) });
    expect(await verifyTurnstileDetailed("tok_http", undefined, "sec_arg")).toEqual({
      ok: false,
      reason: "http_error",
      status: 502,
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, "error-codes": ["timeout-or-duplicate"] }),
    });
    expect(await verifyTurnstileDetailed("tok_dup", undefined, "sec_arg")).toEqual({
      ok: false,
      reason: "siteverify_rejected",
      errorCodes: ["timeout-or-duplicate"],
    });

    fetchMock.mockRejectedValueOnce(new Error("timeout"));
    expect(await verifyTurnstileToken("tok_err", undefined, "sec_arg")).toBe(false);
  });
});
