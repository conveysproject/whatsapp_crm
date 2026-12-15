import { describe, expect, it } from "vitest";
import {
  buildEmbeddedSignupAbortMessage,
  isMetaOrigin,
  parseEmbeddedSignupMessage,
} from "./embedded-signup";

describe("isMetaOrigin", () => {
  it("accepts Meta https origins and rejects spoofs", () => {
    expect(isMetaOrigin("https://www.facebook.com")).toBe(true);
    expect(isMetaOrigin("https://web.facebook.com")).toBe(true);
    expect(isMetaOrigin("https://facebook.com")).toBe(true);
    expect(isMetaOrigin("https://notfacebook.com")).toBe(false);
    expect(isMetaOrigin("http://www.facebook.com")).toBe(false);
    expect(isMetaOrigin("bad")).toBe(false);
  });
});

describe("parseEmbeddedSignupMessage", () => {
  it("parses FINISH events with WABA, phone, business, and channel IDs", () => {
    const raw = JSON.stringify({
      type: "WA_EMBEDDED_SIGNUP",
      event: "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
      data: {
        waba_id: "w1",
        phone_number_id: "p1",
        business_id: "b1",
        page_ids: ["pg1"],
        instagram_account_ids: [],
      },
    });
    expect(parseEmbeddedSignupMessage(raw)).toEqual({
      kind: "finish",
      data: {
        wabaId: "w1",
        phoneNumberId: "p1",
        businessId: "b1",
        pageIds: ["pg1"],
        instagramAccountIds: [],
      },
    });
  });

  it("parses CANCEL events carrying current_step", () => {
    const raw = JSON.stringify({
      type: "WA_EMBEDDED_SIGNUP",
      event: "CANCEL",
      data: { current_step: "WHATSAPP_BUSINESS_APP_ONBOARDING_QR_CODE" },
    });
    expect(parseEmbeddedSignupMessage(raw)).toEqual({
      kind: "cancel",
      step: "WHATSAPP_BUSINESS_APP_ONBOARDING_QR_CODE",
    });
  });

  it("parses ERROR events with error_message and error_id", () => {
    const raw = JSON.stringify({
      type: "WA_EMBEDDED_SIGNUP",
      event: "ERROR",
      data: { error_message: "Number already registered", error_id: "err-42" },
    });
    expect(parseEmbeddedSignupMessage(raw)).toEqual({
      kind: "error",
      message: "Number already registered",
      errorId: "err-42",
    });
  });

  it("ignores non-Meta or malformed payloads", () => {
    expect(parseEmbeddedSignupMessage("not json")).toBeNull();
    expect(parseEmbeddedSignupMessage(JSON.stringify({ type: "OTHER", data: {} }))).toBeNull();
  });
});

describe("buildEmbeddedSignupAbortMessage", () => {
  it("explains popup blockers, mid-flow steps, and Meta SDK errors clearly", () => {
    expect(buildEmbeddedSignupAbortMessage({ reason: "popup_blocked" })).toContain("Allow popups");
    expect(
      buildEmbeddedSignupAbortMessage({
        reason: "cancel",
        step: "WHATSAPP_BUSINESS_APP_ONBOARDING_QR_CODE",
        isSMB: true,
      }),
    ).toContain("scanning the WhatsApp Business App QR code");
    expect(
      buildEmbeddedSignupAbortMessage({
        reason: "sdk_error",
        detail: "Phone in use",
        errorId: "e99",
      }),
    ).toContain("Phone in use");
  });
});
