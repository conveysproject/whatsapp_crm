import {
  DEFAULT_COUNTRY_ISO,
  combineCountryAndPhone,
  findCountryByIso,
  isPlausiblePhoneDigits,
} from "@WBMSG/shared";

// Pure helpers for the sign-up flow: per-screen validation, phone combining, and request building.
export interface IdentityValues {
  firstName: string;
  lastName: string;
  email: string;
  countryIso: string;
  mobileNumber: string;
  password: string;
}

export interface BusinessValues {
  companyName: string;
  companyWebsite: string;
  companyLocation: string;
  industry: string;
  subCategory: string;
  revenue: string;
  termsAccepted: boolean;
}

export interface PhoneVerificationProof {
  e164: string;
  token: string;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePhoneSelection(
  countryIso: string,
  mobileNumber: string,
): { ok: true; e164: string; countryIso: string; dialCode: string } | { ok: false; error: string } {
  const country = findCountryByIso(countryIso) ?? findCountryByIso(DEFAULT_COUNTRY_ISO)!;
  const e164 = combineCountryAndPhone(country.dialCode, mobileNumber);
  if (!e164 || !isPlausiblePhoneDigits(e164)) {
    return { ok: false, error: "Enter a valid mobile number with your country code." };
  }
  return { ok: true, e164, countryIso: country.iso, dialCode: country.dialCode };
}

export function validateIdentityScreen(
  v: IdentityValues,
  opts?: { requirePhoneVerified?: boolean; phoneVerified?: boolean },
): FieldErrors<IdentityValues> {
  const e: FieldErrors<IdentityValues> = {};
  const first = v.firstName.trim();
  const last = v.lastName.trim();
  if (first.length < 1 || first.length > 100) e.firstName = "Enter your first name (up to 100 characters).";
  if (last.length < 1 || last.length > 100) e.lastName = "Enter your last name (up to 100 characters).";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address.";
  const phoneCheck = validatePhoneSelection(v.countryIso, v.mobileNumber);
  if (!phoneCheck.ok) {
    e.mobileNumber = phoneCheck.error;
  } else if (opts?.requirePhoneVerified && !opts.phoneVerified) {
    e.mobileNumber = "Verify your mobile number via WhatsApp OTP to continue.";
  }
  if (v.password.length < 8 || v.password.length > 128) e.password = "Use 8 to 128 characters.";
  return e;
}

export function validateBusinessScreen(v: BusinessValues): FieldErrors<BusinessValues> {
  const e: FieldErrors<BusinessValues> = {};
  if (!v.companyName.trim()) e.companyName = "Company name is required";
  if (!v.companyWebsite.trim()) e.companyWebsite = "Company website is required";
  if (!v.companyLocation.trim()) e.companyLocation = "Company location is required";
  if (!v.industry) e.industry = "Please select your industry";
  if (!v.subCategory) e.subCategory = "Please select a category";
  if (!v.revenue) e.revenue = "Please select annual revenue";
  if (!v.termsAccepted) e.termsAccepted = "You must accept the terms to continue";
  return e;
}

export function buildSignUpBody(
  identity: IdentityValues,
  business: BusinessValues,
  phoneProof: PhoneVerificationProof,
  turnstileToken: string | null,
  hp?: string,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    email: identity.email.trim(),
    password: identity.password,
    firstName: identity.firstName.trim(),
    lastName: identity.lastName.trim(),
    phone: phoneProof.e164,
    phoneVerificationToken: phoneProof.token,
    business: {
      companyName: business.companyName.trim(),
      companyWebsite: business.companyWebsite.trim(),
      companyLocation: business.companyLocation.trim(),
      industry: business.industry,
      subCategory: business.subCategory,
      revenue: business.revenue,
    },
  };
  if (turnstileToken) body["turnstileToken"] = turnstileToken;
  if (hp) body["hp"] = hp;
  return body;
}

/** The signupId to keep after a sign-up (re)send: the new one on success, otherwise the previous one. */
export function nextSignupId(previous: string | null, result: { status: number; body: unknown }): string | null {
  if (result.status < 200 || result.status >= 300) return previous;
  const id = (result.body as { signupId?: unknown } | null)?.signupId;
  return typeof id === "string" && id ? id : previous;
}
