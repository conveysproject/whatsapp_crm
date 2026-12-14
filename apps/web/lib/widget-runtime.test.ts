import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import vm from "node:vm";

const WIDGET_JS_PATH = join(
  fileURLToPath(new URL("..", import.meta.url)),
  "public/widget/v1/widget.js"
);

class FakeElement {
  id = "";
  className = "";
  style: Record<string, string> = {};
  attributes: Record<string, string> = {};
  children: FakeElement[] = [];
  parentNode: FakeElement | null = null;
  shadowRoot: FakeElement | null = null;
  listeners: Record<string, Array<(ev: unknown) => void>> = {};
  value = "";
  href = "";
  src = "";
  alt = "";
  target = "";
  rel = "";
  rows = 0;
  type = "";
  private _text = "";
  private _html = "";
  private _classes = new Set<string>();

  constructor(public tagName: string) {}

  get textContent() {
    return this._text;
  }
  set textContent(v: string) {
    this._text = String(v);
  }
  get innerHTML() {
    return this._html;
  }
  set innerHTML(v: string) {
    this._html = String(v);
  }

  classList = {
    add: (...names: string[]) => names.forEach((n) => this._classes.add(n)),
    remove: (...names: string[]) => names.forEach((n) => this._classes.delete(n)),
    toggle: (name: string, force?: boolean) => {
      const next = force === undefined ? !this._classes.has(name) : force;
      if (next) this._classes.add(name);
      else this._classes.delete(name);
      return next;
    },
    contains: (name: string) => this._classes.has(name),
  };

  setAttribute(k: string, v: string) {
    this.attributes[k] = String(v);
  }
  getAttribute(k: string) {
    return this.attributes[k] ?? null;
  }
  appendChild(child: FakeElement) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child: FakeElement) {
    this.children = this.children.filter((c) => c !== child);
    child.parentNode = null;
    return child;
  }
  attachShadow() {
    this.shadowRoot = new FakeElement("#shadow");
    return this.shadowRoot;
  }
  addEventListener(type: string, fn: (ev: unknown) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  click() {
    for (const fn of this.listeners["click"] ?? []) fn({});
  }
  focus() {}
}

describe("public widget.js runtime", () => {
  it("loads config over fetch, mounts Shadow DOM, escapes text, and opens wa.me link", async () => {
    const code = readFileSync(WIDGET_JS_PATH, "utf8");
    const body = new FakeElement("body");
    const docListeners: Record<string, Array<(ev: unknown) => void>> = {};
    const fakeDoc = {
      body,
      title: "Pricing Page",
      currentScript: { src: "https://crm.example.com/widget/v1/widget.js", getAttribute: () => null },
      createElement: (tag: string) => new FakeElement(tag),
      getElementById: (id: string) => body.children.find((c) => c.id === id) ?? null,
      addEventListener: (t: string, fn: (ev: unknown) => void) => {
        (docListeners[t] ??= []).push(fn);
      },
      removeEventListener: () => {},
    };

    const fetchedUrls: string[] = [];
    const fakeWindow: Record<string, unknown> = {
      location: { origin: "https://shop.example.com", href: "https://shop.example.com/pricing" },
      innerWidth: 1280,
      matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
      WaWidgetObject: "waWidget",
      waWidget: Object.assign(
        function q(...args: unknown[]) {
          (fakeWindow["waWidget"] as { q: unknown[][] }).q.push(args);
        },
        { q: [["init", "cw_token12345"]] }
      ),
    };

    const sandbox = {
      window: fakeWindow,
      document: fakeDoc,
      URL,
      encodeURIComponent,
      setTimeout,
      fetch: async (url: string) => {
        fetchedUrls.push(url);
        return {
          ok: true,
          json: async () => ({
            data: {
              formFactor: "full",
              buttonText: "Chat <Now>",
              colorFrom: "#12c665",
              colorTo: "#009446",
              imagePreset: "support",
              customImageUrl: null,
              greeting: "Hello!",
              headerSubtitle: "Replies quickly on WhatsApp",
              introMessage: "Need help?",
              ctaText: "Start Chat on WhatsApp",
              desktopPosition: "right",
              desktopSideSpacing: 24,
              desktopBottomSpacing: 28,
              mobilePosition: "left",
              mobileSideSpacing: 12,
              mobileBottomSpacing: 14,
              phoneNumber: "919907072035",
              prefilledMessage: "Question about {pageTitle}",
              poweredBy: "Acme",
            },
          }),
        };
      },
    };

    vm.runInNewContext(code, sandbox);
    await new Promise((r) => setTimeout(r, 20));

    expect(fetchedUrls).toEqual(["https://crm.example.com/api/public/chat-widget/cw_token12345"]);
    expect(body.children).toHaveLength(1);

    const host = body.children[0]!;
    expect(host.id).toBe("wa-chat-widget-root");
    const shadow = host.shadowRoot!;
    const wrap = shadow.children[1]!;
    expect(wrap.style.right).toBe("24px");
    expect(wrap.style.bottom).toBe("28px");

    const card = wrap.children[0]!;
    const launcher = wrap.children[1]!;
    expect(card.classList.contains("open")).toBe(false);

    // Button text uses textContent (not innerHTML injection)
    const labelSpan = launcher.children[0]!;
    expect(labelSpan.textContent).toBe("Chat <Now>");

    // Header renders greeting + optional subtitle
    const hdr = card.children[0]!;
    const hdrText = hdr.children[0]!;
    expect(hdrText.children[0]!.textContent).toBe("Hello!");
    expect(hdrText.children[1]!.textContent).toBe("Replies quickly on WhatsApp");

    // Clicking launcher opens card
    launcher.click();
    expect(card.classList.contains("open")).toBe(true);

    // Start Chat href has substituted pageTitle, digits-only phone, and custom CTA text
    const cardBody = card.children[1]!;
    const startLink = cardBody.children.find((c) => c.tagName === "a")!;
    expect(startLink.href).toBe("https://wa.me/919907072035?text=Question%20about%20Pricing%20Page");
    expect(startLink.children[0]!.textContent).toBe("Start Chat on WhatsApp");

    // Programmatic hide/show works
    (fakeWindow["waWidget"] as (cmd: string) => void)("hide");
    expect(wrap.classList.contains("hidden")).toBe(true);
    (fakeWindow["waWidget"] as (cmd: string) => void)("show");
    expect(wrap.classList.contains("hidden")).toBe(false);
  });
});
