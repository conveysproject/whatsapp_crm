import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { combineCountryAndPhone } from "@WBMSG/shared";
import { normalizeFullPhone } from "../lib/phone-normalize.js";

/** E.164 (`+` and digits) for a full international number, or null when it is not a valid number. */
export function toE164(raw: string): string | null {
  if (typeof raw !== "string" || raw.length > 40) return null;
  const digits = normalizeFullPhone(raw);
  return digits && digits.length <= 15 ? `+${digits}` : null;
}

/**
 * Normalizes a phone number submitted either as a full E.164 string (`phone`) or split into
 * `countryIso` / `countryCode` + local `phone`. Returns strict E.164 (`+...`) or null.
 */
export function toE164FromParts(input: {
  phone?: string;
  countryIso?: string;
  countryCode?: string;
}): string | null {
  const raw = typeof input.phone === "string" ? input.phone.trim() : "";
  if (!raw || raw.length > 40) return null;

  if (raw.startsWith("+")) {
    return toE164(raw);
  }

  const iso = typeof input.countryIso === "string" ? input.countryIso.trim().toUpperCase() : "";
  if (/^[A-Z]{2}$/.test(iso)) {
    try {
      const parsed = parsePhoneNumberFromString(raw, iso as CountryCode);
      if (parsed?.isValid()) return parsed.number;
    } catch {
      return null;
    }
  }

  const cc = typeof input.countryCode === "string" ? input.countryCode.trim() : "";
  if (cc) {
    const combined = combineCountryAndPhone(cc, raw);
    return combined ? toE164(combined) : null;
  }

  return toE164(raw);
}
