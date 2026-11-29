import { afterEach, describe, it, expect, vi } from "vitest";

const { mockSendMail, mockCreateTransport } = vi.hoisted(() => {
  const sendMailFn = vi.fn().mockResolvedValue({ messageId: "test-id" });
  const createTransportFn = vi.fn().mockReturnValue({ sendMail: sendMailFn });
  return { mockSendMail: sendMailFn, mockCreateTransport: createTransportFn };
});

// Mock nodemailer so tests never attempt a real SMTP connection.
vi.mock("nodemailer", () => ({
  default: {
    createTransport: mockCreateTransport,
  },
}));

import {
  buildLeadNotificationEmail,
  buildAutoReplyEmail,
  MailConfigError,
  sendMail,
} from "./mail";

const data = {
  name: "Riya Shah",
  email: "riya@example.com",
  phone: "+91 98765 43210",
  service: "AI Solutions",
  message: "I need an AI chatbot for my e-commerce site.",
};

describe("buildLeadNotificationEmail", () => {
  it("generates a subject containing name and service", () => {
    const { subject } = buildLeadNotificationEmail(data);
    expect(subject).toContain("Riya Shah");
    expect(subject).toContain("AI Solutions");
  });

  it("generates html containing all submitted fields", () => {
    const { html } = buildLeadNotificationEmail(data);
    expect(html).toContain("Riya Shah");
    expect(html).toContain("riya@example.com");
    expect(html).toContain("+91 98765 43210");
    expect(html).toContain("AI Solutions");
    expect(html).toContain("I need an AI chatbot");
  });

  it("omits the phone row when phone is not provided", () => {
    const { html } = buildLeadNotificationEmail({ ...data, phone: undefined });
    expect(html).not.toContain("+91 98765 43210");
  });
});

describe("buildAutoReplyEmail", () => {
  it("generates a subject containing the visitor name", () => {
    const { subject } = buildAutoReplyEmail({ name: "Riya Shah", service: "AI Solutions" });
    expect(subject).toContain("Riya Shah");
  });

  it("generates html mentioning the service they enquired about", () => {
    const { html } = buildAutoReplyEmail({ name: "Riya Shah", service: "AI Solutions" });
    expect(html).toContain("AI Solutions");
  });

  it("includes Conveys contact info in the html", () => {
    const { html } = buildAutoReplyEmail({ name: "Riya", service: "AI Solutions" });
    expect(html).toContain("info@conveys.in");
    expect(html).toContain("+91 99070 72035");
  });
});

describe("sendMail", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("fails fast with MailConfigError when SMTP credentials are missing", async () => {
    vi.stubEnv("SMTP_USER", "");
    vi.stubEnv("SMTP_PASS", "");
    await expect(
      sendMail({ to: "riya@example.com", subject: "Hi", html: "<p>Hi</p>" }),
    ).rejects.toThrow(MailConfigError);
    expect(mockCreateTransport).not.toHaveBeenCalled();
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  it("sends email via GoDaddy SMTP transport when credentials are present", async () => {
    vi.stubEnv("SMTP_USER", "info@conveys.in");
    vi.stubEnv("SMTP_PASS", "test-pass");
    await sendMail({
      to: ["a@example.com", "b@example.com"],
      replyTo: "riya@example.com",
      subject: "Subject",
      html: "<p>Body</p>",
    });
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtpout.secureserver.net",
        port: 465,
        secure: true,
        auth: { user: "info@conveys.in", pass: "test-pass" },
      }),
    );
    expect(mockSendMail).toHaveBeenCalledWith({
      from: "Conveys <info@conveys.in>",
      to: "a@example.com, b@example.com",
      subject: "Subject",
      html: "<p>Body</p>",
      replyTo: "riya@example.com",
    });
  });
});
