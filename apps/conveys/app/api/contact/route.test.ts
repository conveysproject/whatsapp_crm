import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";
import { sendMail } from "../../../lib/mail";
import { checkRateLimit } from "../../../lib/rate-limit";

vi.mock("../../../lib/mail", () => ({
  sendMail: vi.fn().mockResolvedValue(undefined),
  buildLeadNotificationEmail: vi.fn().mockReturnValue({ subject: "test subject", html: "<p>test</p>" }),
  buildAutoReplyEmail: vi.fn().mockReturnValue({ subject: "test reply", html: "<p>reply</p>" }),
}));

vi.mock("../../../lib/rate-limit", () => ({
  checkRateLimit: vi.fn().mockReturnValue(true),
}));

function makeRequest(body: unknown, ip = "1.2.3.4"): Request {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

const validBody = {
  name: "Riya Shah",
  email: "riya@example.com",
  service: "AI Solutions",
  message: "Hello from the test.",
};

describe("POST /api/contact", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checkRateLimit).mockReturnValue(true);
    vi.mocked(sendMail).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.TURNSTILE_SECRET_KEY;
  });

  it("returns 200 with ok:true on a valid submission", async () => {
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(200);
    const data = await res.json() as { ok: boolean };
    expect(data.ok).toBe(true);
  });

  it("calls sendMail exactly twice — notification + auto-reply", async () => {
    await POST(makeRequest(validBody));
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("routes notification to CONTACT_TO_EMAIL and auto-reply to submitter", async () => {
    await POST(makeRequest(validBody));
    const calls = vi.mocked(sendMail).mock.calls;
    expect(calls[0]?.[0]?.to).toBe("info@conveys.in");
    expect(calls[1]?.[0]?.to).toBe(validBody.email);
  });

  it("returns 400 when required fields are missing", async () => {
    const res = await POST(makeRequest({ name: "Riya" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid email format", async () => {
    const res = await POST(makeRequest({ ...validBody, email: "not-an-email" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when message exceeds 2000 characters", async () => {
    const res = await POST(makeRequest({ ...validBody, message: "x".repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it("returns 429 when the rate limit is exceeded", async () => {
    vi.mocked(checkRateLimit).mockReturnValue(false);
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(429);
  });

  it("returns 500 and logs when sendMail throws", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(sendMail).mockRejectedValue(new Error("SMTP transport error"));
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(500);
    expect(errSpy).toHaveBeenCalledWith(
      "[contact] Failed to send email:",
      "SMTP transport error",
    );
  });

  it("returns 503 when MailConfigError is thrown", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const cfgErr = new Error("Missing SMTP credentials");
    cfgErr.name = "MailConfigError";
    vi.mocked(sendMail).mockRejectedValue(cfgErr);
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(503);
    expect(errSpy).toHaveBeenCalledWith(
      "[contact] Failed to send email:",
      "Missing SMTP credentials",
    );
  });

  it("rejects triggered honeypot without sending email", async () => {
    const res = await POST(makeRequest({ ...validBody, hp: "bot-filled" }));
    expect(res.status).toBe(400);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("enforces Turnstile when TURNSTILE_SECRET_KEY is configured", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) });
    vi.stubGlobal("fetch", fetchMock);

    const missing = await POST(makeRequest(validBody));
    expect(missing.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const failed = await POST(makeRequest({ ...validBody, turnstileToken: "bad" }));
    expect(failed.status).toBe(400);
    expect(sendMail).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    const passed = await POST(makeRequest({ ...validBody, turnstileToken: "good" }));
    expect(passed.status).toBe(200);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });
});
