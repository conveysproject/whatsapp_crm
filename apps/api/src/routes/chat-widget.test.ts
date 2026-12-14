import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { validateChatWidgetInput } from "../lib/chat-widget.js";

const R2_BASE = "https://pub.test-r2.dev";

const mockUpload = vi.fn();
const mockDelete = vi.fn();
vi.mock("../lib/r2.js", () => ({
  uploadToR2: (...a: unknown[]) => mockUpload(...a),
  deleteFromR2: (...a: unknown[]) => mockDelete(...a),
  R2_PUBLIC_URL: "https://pub.test-r2.dev",
}));

const mockResolveBrand = vi.fn();
const mockIsAllowedAssetUrl = vi.fn((u: string | null | undefined) => typeof u === "string" && u.startsWith("https://pub.test-r2.dev/"));
vi.mock("../lib/brand.js", () => ({
  resolveBrand: (...a: unknown[]) => mockResolveBrand(...a),
  isAllowedAssetUrl: (u: string | null | undefined) => mockIsAllowedAssetUrl(u),
}));

const mockPrisma = {
  chatWidget: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn() },
  vendorSetting: { findUnique: vi.fn() },
  organization: { findUnique: vi.fn() },
};

let auth: {
  userId: string;
  organizationId: string;
  role: string;
  permissions: Record<string, string>;
  teamId: null;
  teamRole: null;
};

interface FoundRoute {
  method: string;
  url: string;
  config: Record<string, unknown> | undefined;
}

async function buildApp(found?: FoundRoute[]): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.decorate("prisma", mockPrisma as unknown as PrismaClient);
  if (found) {
    app.addHook("onRoute", (r) => {
      const methods = Array.isArray(r.method) ? r.method : [r.method];
      for (const method of methods) {
        found.push({ method, url: r.url, config: r.config as Record<string, unknown> | undefined });
      }
    });
  }
  app.addHook("onRequest", async (req) => {
    req.auth = auth as never;
  });
  await app.register((await import("@fastify/multipart")).default);
  const { chatWidgetRouter } = await import("./chat-widget.js");
  await app.register(chatWidgetRouter, { prefix: "/v1" });
  return app;
}

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from([0, 0, 0, 13]),
  Buffer.from("IHDR"),
  Buffer.alloc(32),
]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

function multipart(buf: Buffer, mime: string, filename: string) {
  const boundary = "----widget-boundary";
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`),
    buf,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return { payload: body, headers: { "content-type": `multipart/form-data; boundary=${boundary}` } };
}

const VALID_BODY = {
  isActive: true,
  formFactor: "full",
  buttonText: "Chat with us",
  colorFrom: "#12c665",
  colorTo: "#009446",
  imagePreset: "support",
  greeting: "Hi there!",
  headerSubtitle: "Replies quickly on WhatsApp",
  introMessage: "Ask us anything on WhatsApp.",
  ctaText: "Start Chat on WhatsApp",
  hidePoweredBy: false,
  desktopPosition: "right",
  desktopSideSpacing: 20,
  desktopBottomSpacing: 20,
  mobilePosition: "left",
  mobileSideSpacing: 16,
  mobileBottomSpacing: 18,
  phoneNumber: "+91 99070 72035",
  prefilledMessage: "Hello!",
};

const STORED_ROW = {
  id: "w-1",
  organizationId: "org-A",
  token: "cw_0123456789abcdef01234567",
  isActive: true,
  formFactor: "full",
  buttonText: "Chat with us",
  colorFrom: "#12c665",
  colorTo: "#009446",
  imagePreset: "support",
  customImageUrl: null as string | null,
  greeting: "Hi there!",
  headerSubtitle: "Replies quickly on WhatsApp",
  introMessage: "Ask us anything on WhatsApp.",
  ctaText: "Start Chat on WhatsApp",
  hidePoweredBy: false,
  desktopPosition: "right",
  desktopSideSpacing: 20,
  desktopBottomSpacing: 20,
  mobilePosition: "left",
  mobileSideSpacing: 16,
  mobileBottomSpacing: 18,
  phoneNumber: "919907072035",
  prefilledMessage: "Hello!",
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  process.env["R2_PUBLIC_URL"] = R2_BASE;
  auth = {
    userId: "u-1",
    organizationId: "org-A",
    role: "admin",
    permissions: { settings_access: "allow" },
    teamId: null,
    teamRole: null,
  };
  mockPrisma.chatWidget.findUnique.mockResolvedValue(null);
  mockPrisma.vendorSetting.findUnique.mockResolvedValue({ value: "+919907072035" });
  mockPrisma.organization.findUnique.mockResolvedValue({ phone: null });
  mockResolveBrand.mockResolvedValue({ name: "TestBrand", hidePoweredBy: false });
  mockUpload.mockResolvedValue({ key: "chat-widget/org-A/avatar.png", url: `${R2_BASE}/chat-widget/org-A/avatar.png` });
  mockDelete.mockResolvedValue(undefined);
});

afterEach(() => {
  delete process.env["R2_PUBLIC_URL"];
});

describe("validateChatWidgetInput", () => {
  it("normalizes a valid phone number and lower-cases hex colors", () => {
    const res = validateChatWidgetInput({ ...VALID_BODY, colorFrom: "#ABCDEF", colorTo: "#123456" });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.phoneNumber).toBe("919907072035");
      expect(res.value.colorFrom).toBe("#abcdef");
      expect(res.value.colorTo).toBe("#123456");
    }
  });

  it("rejects XSS brackets, bad hex colors, out-of-range spacing, and invalid phone", () => {
    expect(validateChatWidgetInput({ ...VALID_BODY, greeting: "<script>" }).ok).toBe(false);
    expect(validateChatWidgetInput({ ...VALID_BODY, headerSubtitle: "<b>sub</b>" }).ok).toBe(false);
    expect(validateChatWidgetInput({ ...VALID_BODY, ctaText: "" }).ok).toBe(false);
    expect(validateChatWidgetInput({ ...VALID_BODY, introMessage: "hi <b>" }).ok).toBe(false);
    expect(validateChatWidgetInput({ ...VALID_BODY, colorFrom: "green" }).ok).toBe(false);
    expect(validateChatWidgetInput({ ...VALID_BODY, desktopSideSpacing: 500 }).ok).toBe(false);
    expect(validateChatWidgetInput({ ...VALID_BODY, phoneNumber: "123" }).ok).toBe(false);
  });
});

describe("chat-widget routes", () => {
  it("enforces RBAC: denies whatsappAdmin and agent without settings_access", async () => {
    const app = await buildApp();
    for (const role of ["whatsappAdmin", "agent", "viewer"]) {
      auth = { ...auth, role, permissions: role === "whatsappAdmin" ? { settings_access: "allow" } : {} };
      expect((await app.inject({ method: "GET", url: "/v1/chat-widget" })).statusCode).toBe(403);
      expect((await app.inject({ method: "PUT", url: "/v1/chat-widget", payload: VALID_BODY })).statusCode).toBe(403);
    }
    auth = { ...auth, role: "manager", permissions: { settings_access: "allow" } };
    expect((await app.inject({ method: "GET", url: "/v1/chat-widget" })).statusCode).toBe(200);
    await app.close();
  });

  it("GET /v1/chat-widget returns defaults prefilled with connected phone when unsaved", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/v1/chat-widget" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { data: { hasSaved: boolean; token: null; phoneNumber: string; connectedPhoneNumber: string } };
    expect(body.data.hasSaved).toBe(false);
    expect(body.data.token).toBeNull();
    expect(body.data.phoneNumber).toBe("919907072035");
    expect(body.data.connectedPhoneNumber).toBe("919907072035");
    await app.close();
  });

  it("PUT /v1/chat-widget upserts config and rejects custom preset without uploaded image", async () => {
    const app = await buildApp();
    const bad = await app.inject({ method: "PUT", url: "/v1/chat-widget", payload: { ...VALID_BODY, imagePreset: "custom" } });
    expect(bad.statusCode).toBe(400);

    mockPrisma.chatWidget.upsert.mockResolvedValue(STORED_ROW);
    const ok = await app.inject({ method: "PUT", url: "/v1/chat-widget", payload: VALID_BODY });
    expect(ok.statusCode).toBe(200);
    expect(mockPrisma.chatWidget.upsert).toHaveBeenCalledTimes(1);
    const json = ok.json() as { data: { hasSaved: boolean; token: string } };
    expect(json.data.hasSaved).toBe(true);
    expect(json.data.token).toBe(STORED_ROW.token);
    await app.close();
  });

  it("POST /v1/chat-widget/regenerate-token rotates token or 404s if unsaved", async () => {
    const app = await buildApp();
    const missing = await app.inject({ method: "POST", url: "/v1/chat-widget/regenerate-token" });
    expect(missing.statusCode).toBe(404);

    mockPrisma.chatWidget.findUnique.mockResolvedValue({ id: "w-1" });
    mockPrisma.chatWidget.update.mockResolvedValue({ ...STORED_ROW, token: "cw_newtoken1234567890" });
    const rotated = await app.inject({ method: "POST", url: "/v1/chat-widget/regenerate-token" });
    expect(rotated.statusCode).toBe(200);
    expect((rotated.json() as { data: { token: string } }).data.token).toBe("cw_newtoken1234567890");
    await app.close();
  });

  it("POST and DELETE /v1/chat-widget/image validate magic bytes and clean up old R2 assets", async () => {
    const app = await buildApp();
    const bad = await app.inject({ method: "POST", url: "/v1/chat-widget/image", ...multipart(SVG, "image/svg+xml", "x.svg") });
    expect(bad.statusCode).toBe(415);

    const oldUrl = `${R2_BASE}/chat-widget/org-A/old.png`;
    mockPrisma.chatWidget.findUnique.mockResolvedValue({ customImageUrl: oldUrl });
    mockPrisma.chatWidget.upsert.mockResolvedValue({
      ...STORED_ROW,
      imagePreset: "custom",
      customImageUrl: `${R2_BASE}/chat-widget/org-A/avatar.png`,
    });
    const ok = await app.inject({ method: "POST", url: "/v1/chat-widget/image", ...multipart(PNG, "image/png", "logo.png") });
    expect(ok.statusCode).toBe(200);
    expect(mockUpload).toHaveBeenCalledWith(expect.any(Buffer), "org-A", "image/png", "chat-widget/org-A");
    expect(mockDelete).toHaveBeenCalledWith("chat-widget/org-A/old.png");

    mockPrisma.chatWidget.findUnique.mockResolvedValue({
      id: "w-1",
      imagePreset: "custom",
      customImageUrl: `${R2_BASE}/chat-widget/org-A/avatar.png`,
    });
    mockPrisma.chatWidget.update.mockResolvedValue({ ...STORED_ROW, imagePreset: "none", customImageUrl: null });
    const del = await app.inject({ method: "DELETE", url: "/v1/chat-widget/image" });
    expect(del.statusCode).toBe(200);
    expect(mockDelete).toHaveBeenCalledWith("chat-widget/org-A/avatar.png");
    await app.close();
  });

  it("GET /v1/public/chat-widget/:token is public, rate-limited, hides inactive widgets, and omits internal IDs", async () => {
    const found: FoundRoute[] = [];
    const app = await buildApp(found);
    const pubRoute = found.find((r) => r.url === "/v1/public/chat-widget/:token");
    expect(pubRoute?.config).toMatchObject({ public: true });

    expect((await app.inject({ method: "GET", url: "/v1/public/chat-widget/bad!" })).statusCode).toBe(404);
    mockPrisma.chatWidget.findUnique.mockResolvedValue({ ...STORED_ROW, isActive: false });
    expect((await app.inject({ method: "GET", url: `/v1/public/chat-widget/${STORED_ROW.token}` })).statusCode).toBe(404);

    mockPrisma.chatWidget.findUnique.mockResolvedValue(STORED_ROW);
    mockResolveBrand.mockResolvedValue({ name: "Acme", hidePoweredBy: false });
    const res = await app.inject({ method: "GET", url: `/v1/public/chat-widget/${STORED_ROW.token}` });
    expect(res.statusCode).toBe(200);
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    const body = res.json() as { data: Record<string, unknown> };
    expect(body.data["poweredBy"]).toBe("Acme");
    expect(body.data["headerSubtitle"]).toBe("Replies quickly on WhatsApp");
    expect(body.data["ctaText"]).toBe("Start Chat on WhatsApp");
    expect(body.data["organizationId"]).toBeUndefined();
    expect(body.data["token"]).toBeUndefined();

    mockResolveBrand.mockResolvedValue({ name: "Acme", hidePoweredBy: true });
    const hiddenRes = await app.inject({ method: "GET", url: `/v1/public/chat-widget/${STORED_ROW.token}` });
    expect((hiddenRes.json() as { data: { poweredBy: null } }).data.poweredBy).toBeNull();

    mockResolveBrand.mockResolvedValue({ name: "Acme", hidePoweredBy: false });
    mockPrisma.chatWidget.findUnique.mockResolvedValue({ ...STORED_ROW, hidePoweredBy: true });
    const widgetHiddenRes = await app.inject({ method: "GET", url: `/v1/public/chat-widget/${STORED_ROW.token}` });
    expect((widgetHiddenRes.json() as { data: { poweredBy: null } }).data.poweredBy).toBeNull();
    await app.close();
  });
});
