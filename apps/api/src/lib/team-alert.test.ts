import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockSendMail } = vi.hoisted(() => ({ mockSendMail: vi.fn() }));
vi.mock("./mail.js", () => ({ sendMail: mockSendMail }));

import {
  buildTeamAlertEmail,
  getConveysAlertEmail,
  lookupAlertContext,
  notifyConveysTeam,
  resetAlertCooldownsForTests,
  shouldSendCooldownAlert,
} from "./team-alert.js";

describe("team-alert", () => {
  const prevContact = process.env["CONTACT_TO_EMAIL"];
  const prevBilling = process.env["BILLING_OWNER_EMAIL"];

  beforeEach(() => {
    vi.clearAllMocks();
    resetAlertCooldownsForTests();
    delete process.env["CONTACT_TO_EMAIL"];
    delete process.env["BILLING_OWNER_EMAIL"];
  });

  afterEach(() => {
    if (prevContact === undefined) delete process.env["CONTACT_TO_EMAIL"];
    else process.env["CONTACT_TO_EMAIL"] = prevContact;
    if (prevBilling === undefined) delete process.env["BILLING_OWNER_EMAIL"];
    else process.env["BILLING_OWNER_EMAIL"] = prevBilling;
  });

  it("resolves general and billing alert recipients defaulting to info@conveys.in", () => {
    expect(getConveysAlertEmail("general")).toBe("info@conveys.in");
    expect(getConveysAlertEmail("billing")).toBe("info@conveys.in");

    process.env["CONTACT_TO_EMAIL"] = "ops@conveys.in";
    expect(getConveysAlertEmail("general")).toBe("ops@conveys.in");
    expect(getConveysAlertEmail("billing")).toBe("ops@conveys.in");

    process.env["BILLING_OWNER_EMAIL"] = "accounts@conveys.in";
    expect(getConveysAlertEmail("billing")).toBe("accounts@conveys.in");
  });

  it("builds escaped HTML alerts with IST and UTC timestamps", () => {
    const mail = buildTeamAlertEmail({
      title: "Payment <Test>",
      subject: "[Alert] Acme",
      fromName: "WBMSG Test Alert",
      replyTo: "buyer@acme.in",
      occurredAt: new Date("2026-12-16T03:00:00.000Z"),
      rows: [
        ["Organization", "Acme & Co"],
        ["Empty Field", ""],
        ["Flag", true],
      ],
    });

    expect(mail.to).toBe("info@conveys.in");
    expect(mail.fromName).toBe("WBMSG Test Alert");
    expect(mail.replyTo).toBe("buyer@acme.in");
    expect(mail.html).toContain("Payment &lt;Test&gt;");
    expect(mail.html).toContain("Acme &amp; Co");
    expect(mail.html).not.toContain("Empty Field");
    expect(mail.html).toContain("Yes");
    expect(mail.html).toContain("2026-12-16T03:00:00.000Z");
  });

  it("suppresses repeated cooldown keys within the window", () => {
    expect(shouldSendCooldownAlert("k1", 1000, 100)).toBe(true);
    expect(shouldSendCooldownAlert("k1", 1000, 500)).toBe(false);
    expect(shouldSendCooldownAlert("k1", 1000, 1100)).toBe(true);
  });

  it("handles async send errors safely without throwing", async () => {
    mockSendMail.mockRejectedValueOnce(new Error("smtp down"));
    const warn = vi.fn();
    notifyConveysTeam({ title: "T", subject: "S", rows: [["A", "B"]] }, { warn }, "[TEST] failed");
    await vi.waitFor(() => {
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith({ err: "smtp down" }, "[TEST] failed");
    });
  });

  it("safely returns empty fields when Prisma mock lacks lookup methods", async () => {
    expect(await lookupAlertContext({}, "org-1", "u-1")).toEqual({
      orgName: "",
      orgPhone: "",
      userName: "",
      userEmail: "",
      userPhone: "",
      adminEmails: "",
    });
  });
});
