import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMailMock = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/mail", () => ({ sendMail: sendMailMock }));

import { resetContactRateLimitForTests } from "../../../lib/contact-rate-limit";
import { POST } from "./route";

const ORIGIN = "http://localhost:3000";
const makeReq = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(`${ORIGIN}/api/contact`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      origin: ORIGIN,
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.5",
      ...headers,
    },
  });

const valid = {
  name: "Aarav",
  email: "aarav@example.com",
  topic: "Support",
  message: "Need help setting up WABA.",
};

describe("POST /api/contact (web)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetContactRateLimitForTests();
    sendMailMock.mockResolvedValue(undefined);
    delete process.env["TURNSTILE_SECRET_KEY"];
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env["TURNSTILE_SECRET_KEY"];
  });

  it("rejects cross-origin requests with 403", async () => {
    const res = await POST(makeReq(valid, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it("rejects honeypot and missing/failed Turnstile tokens when enabled", async () => {
    const hpRes = await POST(makeReq({ ...valid, hp: "spam" }));
    expect(hpRes.status).toBe(400);

    process.env["TURNSTILE_SECRET_KEY"] = "secret";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) });
    vi.stubGlobal("fetch", fetchMock);

    expect((await POST(makeReq(valid))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    expect((await POST(makeReq({ ...valid, turnstileToken: "bad" }))).status).toBe(400);
    expect(sendMailMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    const okRes = await POST(makeReq({ ...valid, turnstileToken: "good" }));
    expect(okRes.status).toBe(200);
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });

  it("enforces per-IP 5/10m rate limit", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await POST(makeReq(valid))).status).toBe(200);
    }
    expect((await POST(makeReq(valid))).status).toBe(429);
  });
});
