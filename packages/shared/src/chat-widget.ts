export const WIDGET_FORM_FACTORS = ["full", "mini"] as const;
export type WidgetFormFactor = (typeof WIDGET_FORM_FACTORS)[number];

export const WIDGET_POSITIONS = ["right", "left"] as const;
export type WidgetPosition = (typeof WIDGET_POSITIONS)[number];

export const WIDGET_IMAGE_PRESETS = ["none", "support", "team", "finance", "store", "custom"] as const;
export type WidgetImagePreset = (typeof WIDGET_IMAGE_PRESETS)[number];

export interface WidgetColorPreset {
  id: string;
  label: string;
  from: string;
  to: string;
}

export const WIDGET_COLOR_PRESETS: readonly WidgetColorPreset[] = [
  { id: "original", label: "The Original", from: "#12c665", to: "#009446" },
  { id: "teal-deal", label: "Teal Deal", from: "#0fd3b8", to: "#089e8e" },
  { id: "green-lime", label: "Green Lime", from: "#56e319", to: "#2bb507" },
  { id: "blue-lagoon", label: "Blue Lagoon", from: "#4f46e5", to: "#2563eb" },
  { id: "red-cherry", label: "Red Cherry", from: "#ff4733", to: "#d91b1b" },
  { id: "orange-sunset", label: "Orange Sunset", from: "#ff8c1a", to: "#e8590c" },
  { id: "yellow-sand", label: "Yellow Sand", from: "#f59e0b", to: "#d97706" },
  { id: "pink-margarita", label: "Pink Margarita", from: "#ff4b91", to: "#db2777" },
  { id: "navy-suit", label: "Navy Suit", from: "#1e3a8a", to: "#0f172a" },
  { id: "purple-velvet", label: "Purple Velvet", from: "#a855f7", to: "#7e22ce" },
  { id: "silver-spoon", label: "Silver Spoon", from: "#64748b", to: "#475569" },
  { id: "dark-night", label: "Dark Night", from: "#27272a", to: "#09090b" },
] as const;

export const CHAT_WIDGET_LIMITS = {
  buttonTextMax: 40,
  greetingMax: 80,
  headerSubtitleMax: 100,
  introMessageMax: 280,
  ctaTextMax: 40,
  prefilledMessageMax: 500,
  spacingMin: 0,
  spacingMax: 200,
} as const;

export interface ChatWidgetConfig {
  token: string | null;
  hasSaved: boolean;
  isActive: boolean;
  formFactor: WidgetFormFactor;
  buttonText: string;
  colorFrom: string;
  colorTo: string;
  imagePreset: WidgetImagePreset;
  customImageUrl: string | null;
  greeting: string;
  headerSubtitle: string;
  introMessage: string;
  ctaText: string;
  hidePoweredBy: boolean;
  desktopPosition: WidgetPosition;
  desktopSideSpacing: number;
  desktopBottomSpacing: number;
  mobilePosition: WidgetPosition;
  mobileSideSpacing: number;
  mobileBottomSpacing: number;
  phoneNumber: string;
  prefilledMessage: string;
  connectedPhoneNumber: string | null;
}

export interface ChatWidgetUpdateInput {
  isActive: boolean;
  formFactor: WidgetFormFactor;
  buttonText: string;
  colorFrom: string;
  colorTo: string;
  imagePreset: WidgetImagePreset;
  greeting: string;
  headerSubtitle: string;
  introMessage: string;
  ctaText: string;
  hidePoweredBy: boolean;
  desktopPosition: WidgetPosition;
  desktopSideSpacing: number;
  desktopBottomSpacing: number;
  mobilePosition: WidgetPosition;
  mobileSideSpacing: number;
  mobileBottomSpacing: number;
  phoneNumber: string;
  prefilledMessage: string;
}

export interface PublicChatWidgetConfig {
  formFactor: WidgetFormFactor;
  buttonText: string;
  colorFrom: string;
  colorTo: string;
  imagePreset: WidgetImagePreset;
  customImageUrl: string | null;
  greeting: string;
  headerSubtitle: string;
  introMessage: string;
  ctaText: string;
  desktopPosition: WidgetPosition;
  desktopSideSpacing: number;
  desktopBottomSpacing: number;
  mobilePosition: WidgetPosition;
  mobileSideSpacing: number;
  mobileBottomSpacing: number;
  phoneNumber: string;
  prefilledMessage: string;
  poweredBy: string | null;
}

export const CHAT_WIDGET_DEFAULTS: Omit<ChatWidgetConfig, "token" | "hasSaved" | "connectedPhoneNumber"> = {
  isActive: true,
  formFactor: "full",
  buttonText: "Chat with us",
  colorFrom: "#12c665",
  colorTo: "#009446",
  imagePreset: "support",
  customImageUrl: null,
  greeting: "Hi there!",
  headerSubtitle: "",
  introMessage: "We are here to help you. Chat with us on WhatsApp for any queries.",
  ctaText: "Start Chat",
  hidePoweredBy: false,
  desktopPosition: "right",
  desktopSideSpacing: 20,
  desktopBottomSpacing: 20,
  mobilePosition: "right",
  mobileSideSpacing: 16,
  mobileBottomSpacing: 16,
  phoneNumber: "",
  prefilledMessage: "Hi! I would like to know more.",
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isWidgetHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value.trim());
}

/** Build a clean Click-to-WhatsApp URL using digits-only phone number and encoded text. */
export function buildWhatsAppChatUrl(phoneNumber: string, message?: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  if (!digits) return "#";
  const base = `https://wa.me/${digits}`;
  const trimmed = (message ?? "").trim();
  return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
}

/** Resolve {pageUrl} and {pageTitle} placeholders in the visitor pre-filled message. */
export function resolveWidgetMessageTemplate(template: string, pageUrl?: string, pageTitle?: string): string {
  let out = template;
  if (pageUrl) out = out.replace(/\{pageUrl\}/g, pageUrl);
  if (pageTitle) out = out.replace(/\{pageTitle\}/g, pageTitle);
  return out.trim();
}
