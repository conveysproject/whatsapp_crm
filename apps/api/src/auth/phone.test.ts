import { describe, expect, it } from "vitest";
import { toE164, toE164FromParts } from "./phone.js";

describe("toE164", () => {
  it("normalizes valid international numbers to +digits", () => {
    expect(toE164("+91 87795 06101")).toBe("+918779506101");
    expect(toE164("918779506101")).toBe("+918779506101");
    expect(toE164(" +1 (415) 555-2671 ")).toBe("+14155552671");
  });
  it("rejects junk, partial and over-long input", () => {
    expect(toE164("")).toBeNull();
    expect(toE164("abc")).toBeNull();
    expect(toE164("12345")).toBeNull();
    expect(toE164("+" + "9".repeat(30))).toBeNull();
  });
});

describe("toE164FromParts", () => {
  it("parses national numbers using countryIso or countryCode via libphonenumber-js", () => {
    expect(toE164FromParts({ countryIso: "IN", phone: "9876543210" })).toBe("+919876543210");
    expect(toE164FromParts({ countryIso: "us", phone: "(415) 555-2671" })).toBe("+14155552671");
    expect(toE164FromParts({ countryCode: "+971", phone: "50 123 4567" })).toBe("+971501234567");
    expect(toE164FromParts({ phone: "+44 7911 123456" })).toBe("+447911123456");
  });

  it("rejects invalid national numbers, empty input, or oversized strings", () => {
    expect(toE164FromParts({ countryIso: "IN", phone: "12345" })).toBeNull();
    expect(toE164FromParts({ countryIso: "IN", phone: "" })).toBeNull();
    expect(toE164FromParts({ countryCode: "+91", phone: "abc" })).toBeNull();
    expect(toE164FromParts({ countryIso: "IN", phone: "9".repeat(45) })).toBeNull();
  });
});
