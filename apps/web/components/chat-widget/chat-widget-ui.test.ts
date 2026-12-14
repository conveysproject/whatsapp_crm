import { describe, it, expect } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CHAT_WIDGET_DEFAULTS } from "@WBMSG/shared";
import { brandOf, inBrand } from "@/lib/brand-test-fixtures";
import { ChatWidgetPreview } from "./ChatWidgetPreview";
import { ChatWidgetInstallTab } from "./ChatWidgetInstallTab";
import { ChatWidgetCustomizeForm } from "./ChatWidgetCustomizeForm";

const noop = () => undefined;

const VALUES = {
  ...CHAT_WIDGET_DEFAULTS,
  phoneNumber: "919907072035",
  greeting: "Welcome!",
  headerSubtitle: "Replies in minutes",
  introMessage: "Ask our team anything.",
  ctaText: "Start Chat on WhatsApp",
  prefilledMessage: "Hi team",
};

describe("chat-widget UI components", () => {
  it("renders ChatWidgetPreview respecting brand powered-by settings and WhatsApp URL", () => {
    const shown = renderToStaticMarkup(
      inBrand(
        brandOf({ name: "Acme Desk", hidePoweredBy: false }),
        h(ChatWidgetPreview, {
          values: VALUES,
          customImageUrl: null,
          device: "desktop",
          onDeviceChange: noop,
        })
      )
    );
    expect(shown).toContain("Welcome!");
    expect(shown).toContain("Replies in minutes");
    expect(shown).toContain("Ask our team anything.");
    expect(shown).toContain("Start Chat on WhatsApp");
    expect(shown).toContain("Chat with us");
    expect(shown).toContain("Powered by Acme Desk");
    expect(shown).toContain("https://wa.me/919907072035?text=Hi%20team");

    const hidden = renderToStaticMarkup(
      inBrand(
        brandOf({ name: "Acme Desk", hidePoweredBy: false }),
        h(ChatWidgetPreview, {
          values: { ...VALUES, formFactor: "mini", hidePoweredBy: true },
          customImageUrl: null,
          device: "mobile",
          onDeviceChange: noop,
        })
      )
    );
    expect(hidden).not.toContain("Powered by");
  });

  it("renders ChatWidgetInstallTab prompt before save and code snippet after save", () => {
    const unsaved = renderToStaticMarkup(
      h(ChatWidgetInstallTab, {
        hasSaved: false,
        token: null,
        origin: "https://crm.example.com",
        regenerating: false,
        onGoCustomize: noop,
        onRegenerateToken: noop,
      })
    );
    expect(unsaved).toContain("Save your widget before installing");

    const saved = renderToStaticMarkup(
      h(ChatWidgetInstallTab, {
        hasSaved: true,
        token: "cw_testtoken1234",
        origin: "https://crm.example.com",
        regenerating: false,
        onGoCustomize: noop,
        onRegenerateToken: noop,
      })
    );
    expect(saved).toContain("https://crm.example.com/widget/v1/widget.js");
    expect(saved).toContain("cw_testtoken1234");
  });

  it("renders ChatWidgetCustomizeForm with connected phone helper and save button", () => {
    const html = renderToStaticMarkup(
      h(ChatWidgetCustomizeForm, {
        values: { ...VALUES, phoneNumber: "" },
        errors: {},
        formError: null,
        saving: false,
        uploading: false,
        customImageUrl: null,
        connectedPhoneNumber: "919907072035",
        onChange: noop,
        onDeviceFocus: noop,
        onUploadImage: noop,
        onDeleteImage: noop,
        onSave: noop,
      })
    );
    expect(html).toContain("Save and Set Live");
    expect(html).toContain("Style your WhatsApp chat button");
  });
});
