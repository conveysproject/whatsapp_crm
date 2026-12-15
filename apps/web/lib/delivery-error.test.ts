import { describe, it, expect } from "vitest";
import { formatDeliveryError, shortDeliveryError, extractErrorCode, deliveryErrorHint } from "./delivery-error";

const full = { code: 131049, title: "Healthy ecosystem", message: "Blocked", details: "engagement" };

describe("formatDeliveryError", () => {
  it("formats every part", () => expect(formatDeliveryError(full)).toBe("131049: Healthy ecosystem — Blocked (engagement)"));
  it("omits missing parts", () => {
    expect(formatDeliveryError({ code: 5, title: null, message: null, details: null })).toBe("5");
    expect(formatDeliveryError({ code: null, title: "T", message: null, details: "d" })).toBe("T (d)");
  });
  it("is empty without an error", () => {
    expect(formatDeliveryError(null)).toBe("");
    expect(formatDeliveryError(undefined)).toBe("");
  });
});

describe("shortDeliveryError", () => {
  it("shows title and code", () => expect(shortDeliveryError(full)).toBe("Healthy ecosystem (code 131049)"));
  it("falls back to message, then code only", () => {
    expect(shortDeliveryError({ code: 1, title: null, message: "M", details: null })).toBe("M (code 1)");
    expect(shortDeliveryError({ code: 7, title: null, message: null, details: null })).toBe("Code 7");
    expect(shortDeliveryError({ code: null, title: "T", message: null, details: null })).toBe("T");
  });
  it("is empty without an error", () => {
    expect(shortDeliveryError(null)).toBe("");
    expect(shortDeliveryError({ code: null, title: null, message: null, details: null })).toBe("");
  });
});

describe("deliveryErrorHint", () => {
  it("returns actionable 131049 guidance from object or campaign errorMessage", () => {
    expect(deliveryErrorHint(full)).toMatchObject({ code: "131049", isBillingExempt: true, waitHours: 24 });
    expect(deliveryErrorHint(null, "Meta delivery failed (code 131049)")?.short).toMatch(/not billed/i);
    expect(extractErrorCode("131049")).toBe("131049");
    expect(deliveryErrorHint({ code: 999999, title: "Unknown", message: null, details: null })).toBeNull();
  });
});
