import { describe, it, expect } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ConveysWhatsAppWidget, buildConveysWhatsAppUrl } from "./whatsapp-widget";

describe("ConveysWhatsAppWidget", () => {
  it("builds a clean wa.me link with encoded text", () => {
    expect(buildConveysWhatsAppUrl("Hello Conveys!")).toBe(
      "https://wa.me/919907072035?text=Hello%20Conveys!"
    );
    expect(buildConveysWhatsAppUrl("   ")).toBe("https://wa.me/919907072035");
  });

  it("renders the floating WhatsApp launcher", () => {
    const html = renderToStaticMarkup(h(ConveysWhatsAppWidget));
    expect(html).toContain("Chat with us on WhatsApp");
    expect(html).toContain("Chat with us");
  });
});
