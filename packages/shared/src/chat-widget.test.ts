import { describe, it, expect } from "vitest";
import {
  buildWhatsAppChatUrl,
  isWidgetHexColor,
  resolveWidgetMessageTemplate,
  WIDGET_COLOR_PRESETS,
} from "./chat-widget.js";

describe("chat-widget shared helpers", () => {
  it("validates 6-digit hex colors", () => {
    expect(isWidgetHexColor("#12c665")).toBe(true);
    expect(isWidgetHexColor(" #ABCDEF ")).toBe(true);
    expect(isWidgetHexColor("#123")).toBe(false);
    expect(isWidgetHexColor("red")).toBe(false);
    expect(isWidgetHexColor(null)).toBe(false);
  });

  it("ships 12 valid gradient presets", () => {
    expect(WIDGET_COLOR_PRESETS).toHaveLength(12);
    for (const preset of WIDGET_COLOR_PRESETS) {
      expect(isWidgetHexColor(preset.from)).toBe(true);
      expect(isWidgetHexColor(preset.to)).toBe(true);
    }
  });

  it("builds wa.me URL with digits-only phone and encoded text", () => {
    expect(buildWhatsAppChatUrl("+91 99070-72035", "Hello & welcome!")).toBe(
      "https://wa.me/919907072035?text=Hello%20%26%20welcome!"
    );
    expect(buildWhatsAppChatUrl("+1 (415) 555-0100", "   ")).toBe("https://wa.me/14155550100");
    expect(buildWhatsAppChatUrl("", "Hi")).toBe("#");
  });

  it("substitutes page placeholders when provided", () => {
    expect(
      resolveWidgetMessageTemplate(
        "Hi, I have a question about {pageTitle} ({pageUrl})",
        "https://shop.example.com/p/1",
        "Pro Plan"
      )
    ).toBe("Hi, I have a question about Pro Plan (https://shop.example.com/p/1)");
  });
});
