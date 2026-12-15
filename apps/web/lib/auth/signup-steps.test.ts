import { describe, expect, it } from "vitest";
import {
  buildSignUpBody,
  nextSignupId,
  validateBusinessScreen,
  validateIdentityScreen,
  validatePhoneSelection,
} from "./signup-steps";

const ok = {
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  countryIso: "IN",
  mobileNumber: "9876543210",
  password: "longenough1",
};
const proof = { e164: "+919876543210", token: "proof-tok-123" };
const biz = {
  companyName: " Acme ",
  companyWebsite: "www.acme.com",
  companyLocation: "Mumbai",
  industry: "Retail",
  subCategory: "E-commerce",
  revenue: "Less than $10K",
  termsAccepted: true,
};

describe("validatePhoneSelection", () => {
  it("combines country dial code with local digits cleanly", () => {
    expect(validatePhoneSelection("IN", "98765 43210")).toEqual({
      ok: true,
      e164: "+919876543210",
      countryIso: "IN",
      dialCode: "+91",
    });
    expect(validatePhoneSelection("US", "415-555-2671")).toEqual({
      ok: true,
      e164: "+14155552671",
      countryIso: "US",
      dialCode: "+1",
    });
  });

  it("rejects empty or implausible mobile numbers", () => {
    expect(validatePhoneSelection("IN", "123")).toEqual({
      ok: false,
      error: "Enter a valid mobile number with your country code.",
    });
  });
});

describe("validateIdentityScreen", () => {
  it("accepts valid values", () => {
    expect(validateIdentityScreen(ok)).toEqual({});
    expect(validateIdentityScreen(ok, { requirePhoneVerified: true, phoneVerified: true })).toEqual({});
  });
  it("requires names of 1-100 chars", () => {
    expect(validateIdentityScreen({ ...ok, firstName: "  " }).firstName).toBeTruthy();
    expect(validateIdentityScreen({ ...ok, lastName: "x".repeat(101) }).lastName).toBeTruthy();
  });
  it("checks email format", () => {
    expect(validateIdentityScreen({ ...ok, email: "nope" }).email).toBeTruthy();
  });
  it("checks mobile number format and OTP verification requirement", () => {
    expect(validateIdentityScreen({ ...ok, mobileNumber: "12" }).mobileNumber).toBeTruthy();
    expect(validateIdentityScreen(ok, { requirePhoneVerified: true, phoneVerified: false }).mobileNumber).toBe(
      "Verify your mobile number via WhatsApp OTP to continue.",
    );
  });
  it("uses the API wording for password length", () => {
    expect(validateIdentityScreen({ ...ok, password: "short" }).password).toBe("Use 8 to 128 characters.");
    expect(validateIdentityScreen({ ...ok, password: "x".repeat(129) }).password).toBe("Use 8 to 128 characters.");
  });
});

describe("validateBusinessScreen", () => {
  it("accepts a complete form and allows optional business metadata to be empty", () => {
    expect(validateBusinessScreen(biz)).toEqual({});
    expect(
      validateBusinessScreen({
        companyName: "Acme",
        companyWebsite: "",
        companyLocation: "",
        industry: "Retail",
        subCategory: "",
        revenue: "",
        termsAccepted: true,
      }),
    ).toEqual({});
  });
  it("reports missing required fields without blocking on optional website, location, category, or revenue", () => {
    const e = validateBusinessScreen({
      companyName: "",
      companyWebsite: "",
      companyLocation: "",
      industry: "",
      subCategory: "",
      revenue: "",
      termsAccepted: false,
    });
    expect(e).toEqual({
      companyName: "Company name is required",
      industry: "Please select your industry",
      termsAccepted: "You must accept the terms to continue",
    });
  });
});

describe("buildSignUpBody", () => {
  it("trims values, includes verified phone proof, nests business, and omits terms", () => {
    const body = buildSignUpBody({ ...ok, email: " ada@example.com ", firstName: " Ada " }, biz, proof, null);
    expect(body).toEqual({
      email: "ada@example.com",
      password: "longenough1",
      firstName: "Ada",
      lastName: "Lovelace",
      phone: "+919876543210",
      phoneVerificationToken: "proof-tok-123",
      business: {
        companyName: "Acme",
        companyWebsite: "www.acme.com",
        companyLocation: "Mumbai",
        industry: "Retail",
        subCategory: "E-commerce",
        revenue: "Less than $10K",
      },
    });
  });
  it("adds the Turnstile token when present", () => {
    expect(buildSignUpBody(ok, biz, proof, "tok")["turnstileToken"]).toBe("tok");
  });
});

describe("nextSignupId", () => {
  it("takes the new id on success", () => {
    expect(nextSignupId("old", { status: 202, body: { ok: true, signupId: "new" } })).toBe("new");
  });
  it("keeps the old id when the re-send fails", () => {
    expect(nextSignupId("old", { status: 429, body: null })).toBe("old");
    expect(nextSignupId("old", { status: 503, body: null })).toBe("old");
  });
  it("keeps the old id when a success has no signupId", () => {
    expect(nextSignupId("old", { status: 202, body: { ok: true } })).toBe("old");
  });
});
