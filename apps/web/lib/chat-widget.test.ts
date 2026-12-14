import { describe, it, expect } from "vitest";
import { CHAT_WIDGET_DEFAULTS, type ChatWidgetConfig } from "@WBMSG/shared";
import {
  buildWidgetHtmlSnippet,
  buildWidgetNextSnippet,
  buildWidgetOneLineSnippet,
  formFromWidgetConfig,
  preCheckWidgetImage,
  validateChatWidgetForm,
} from "./chat-widget";

const SAMPLE_CONFIG: ChatWidgetConfig = {
  ...CHAT_WIDGET_DEFAULTS,
  token: "cw_abc123456789",
  hasSaved: true,
  phoneNumber: "919907072035",
  connectedPhoneNumber: "919907072035",
};

describe("chat-widget web helpers", () => {
  it("validates form values and catches invalid inputs", () => {
    const base = formFromWidgetConfig(SAMPLE_CONFIG);
    expect(validateChatWidgetForm(base)).toEqual({});

    const bad = validateChatWidgetForm({
      ...base,
      buttonText: "",
      colorFrom: "nope",
      greeting: "<script>",
      headerSubtitle: "<bad>",
      ctaText: "",
      desktopSideSpacing: 250,
      phoneNumber: "123",
    });
    expect(bad.buttonText).toBeDefined();
    expect(bad.colorFrom).toBeDefined();
    expect(bad.greeting).toBeDefined();
    expect(bad.headerSubtitle).toBeDefined();
    expect(bad.ctaText).toBeDefined();
    expect(bad.desktopSideSpacing).toBeDefined();
    expect(bad.phoneNumber).toBeDefined();
  });

  it("allows empty buttonText when formFactor is mini", () => {
    const mini = { ...formFromWidgetConfig(SAMPLE_CONFIG), formFactor: "mini" as const, buttonText: "" };
    expect(validateChatWidgetForm(mini)).toEqual({});
  });

  it("checks image mime type and size", () => {
    expect(preCheckWidgetImage({ type: "image/png", size: 5000 })).toBeNull();
    expect(preCheckWidgetImage({ type: "image/svg+xml", size: 100 })).toBe("Use a PNG, JPEG or WebP image.");
    expect(preCheckWidgetImage({ type: "image/jpeg", size: 2 * 1024 * 1024 })).toBe("Image must be 1 MB or smaller.");
    expect(preCheckWidgetImage({ type: "image/png", size: 0 })).toBe("The selected file is empty.");
  });

  it("generates embed snippets with the configured origin and token", () => {
    const html = buildWidgetHtmlSnippet("https://crm.example.com/", "cw_tok123");
    expect(html).toContain("https://crm.example.com/widget/v1/widget.js");
    expect(html).toContain("waWidget('init', 'cw_tok123')");

    expect(buildWidgetOneLineSnippet("https://crm.example.com", "cw_tok123")).toBe(
      '<script async src="https://crm.example.com/widget/v1/widget.js" data-token="cw_tok123"></script>'
    );

    const next = buildWidgetNextSnippet("https://crm.example.com", "cw_tok123");
    expect(next).toContain('data-token="cw_tok123"');
    expect(next).toContain('strategy="afterInteractive"');
  });
});
