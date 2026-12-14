import { describe, expect, it } from "vitest";
import {
  COUNTRY_DIAL_CODES,
  combineCountryAndPhone,
  findCountryByIso,
  isPlausiblePhoneDigits,
  maskPhoneE164,
} from "./phone.js";

describe("shared phone helpers", () => {
  it("keeps unique ISO codes and valid dial codes in COUNTRY_DIAL_CODES", () => {
    const isos = new Set<string>();
    for (const c of COUNTRY_DIAL_CODES) {
      expect(c.iso).toMatch(/^[A-Z]{2}$/);
      expect(c.dialCode).toMatch(/^\+[1-9]\d{0,3}$/);
      expect(c.name.length).toBeGreaterThan(1);
      expect(isos.has(c.iso)).toBe(false);
      isos.add(c.iso);
    }
    expect(findCountryByIso("in")).toEqual({ iso: "IN", name: "India", dialCode: "+91" });
    expect(findCountryByIso("US")?.dialCode).toBe("+1");
  });

  it("combines country dial code and local phone cleanly", () => {
    expect(combineCountryAndPhone("+91", "98765 43210")).toBe("+919876543210");
    expect(combineCountryAndPhone("+1", "(415) 555-2671")).toBe("+14155552671");
    expect(combineCountryAndPhone("+91", "+44 7911 123456")).toBe("+447911123456");
    expect(combineCountryAndPhone("+91", "")).toBe("");
    expect(combineCountryAndPhone("", "9876543210")).toBe("");
  });

  it("validates plausible E.164 digits and masks numbers", () => {
    expect(isPlausiblePhoneDigits("+919876543210")).toBe(true);
    expect(isPlausiblePhoneDigits("+14155552671")).toBe(true);
    expect(isPlausiblePhoneDigits("+01234567")).toBe(false);
    expect(isPlausiblePhoneDigits("919876543210")).toBe(false);
    expect(isPlausiblePhoneDigits("+12345")).toBe(false);
    expect(isPlausiblePhoneDigits("+" + "1".repeat(16))).toBe(false);
    expect(maskPhoneE164("+919876543210")).toBe("+91******3210");
    expect(maskPhoneE164("+123")).toBe("***");
  });
});
