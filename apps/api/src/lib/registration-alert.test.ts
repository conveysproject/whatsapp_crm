import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockSendMail } = vi.hoisted(() => ({ mockSendMail: vi.fn() }));
vi.mock("./mail.js", () => ({ sendMail: mockSendMail }));

import { buildRegistrationAlertEmail, notifySiteRegistration } from "./registration-alert.js";

describe("registration-alert", () => {
  const prevTo = process.env["CONTACT_TO_EMAIL"];

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env["CONTACT_TO_EMAIL"];
  });

  afterEach(() => {
    if (prevTo === undefined) delete process.env["CONTACT_TO_EMAIL"];
    else process.env["CONTACT_TO_EMAIL"] = prevTo;
  });

  it("defaults recipient to info@conveys.in and includes all escaped details", () => {
    const mail = buildRegistrationAlertEmail({
      source: "Email Sign-Up (web)",
      userId: "acct_123",
      email: "founder@acme.in",
      fullName: "Ravi <Sharma>",
      mobileNumber: "+919876543210",
      emailVerified: true,
      phoneVerified: true,
      role: "admin",
      organizationId: "org_456",
      business: {
        companyName: "Acme & Co",
        companyWebsite: "https://acme.in",
        companyLocation: "Mumbai, India",
        industry: "Software",
        subCategory: "CRM",
        revenue: "10L-50L",
      },
      ipAddress: "103.1.2.3",
      userAgent: "Mozilla/5.0",
      registeredAt: new Date("2026-12-16T03:00:00.000Z"),
    });

    expect(mail.to).toBe("info@conveys.in");
    expect(mail.replyTo).toBe("founder@acme.in");
    expect(mail.subject).toBe("[New Registration] Acme & Co (Ravi <Sharma>) — founder@acme.in");
    expect(mail.html).toContain("Acme &amp; Co");
    expect(mail.html).toContain("Ravi &lt;Sharma&gt;");
    expect(mail.html).toContain("+919876543210");
    expect(mail.html).toContain("https://acme.in");
    expect(mail.html).toContain("Mumbai, India");
    expect(mail.html).toContain("Software");
    expect(mail.html).toContain("CRM");
    expect(mail.html).toContain("10L-50L");
    expect(mail.html).toContain("org_456");
    expect(mail.html).toContain("acct_123");
    expect(mail.html).toContain("103.1.2.3");
    expect(mail.html).toContain("2026-12-16T03:00:00.000Z");
  });

  it("sends asynchronously and swallows errors without throwing", async () => {
    mockSendMail.mockRejectedValueOnce(new Error("relay down"));
    const warn = vi.fn();

    notifySiteRegistration(
      {
        source: "Google OAuth Sign-Up",
        userId: "acct_999",
        email: "user@example.com",
        fullName: "Test User",
      },
      { warn },
    );

    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith({ err: "relay down" }, "[REGISTRATION] alert email failed");
    });
  });
});
