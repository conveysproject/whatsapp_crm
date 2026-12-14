import { randomBytes } from "node:crypto";
import {
  CHAT_WIDGET_DEFAULTS,
  CHAT_WIDGET_LIMITS,
  WIDGET_FORM_FACTORS,
  WIDGET_IMAGE_PRESETS,
  WIDGET_POSITIONS,
  isWidgetHexColor,
  type ChatWidgetConfig,
  type ChatWidgetUpdateInput,
  type PublicChatWidgetConfig,
  type WidgetFormFactor,
  type WidgetImagePreset,
  type WidgetPosition,
} from "@WBMSG/shared";
import { normalizeFullPhone } from "./phone-normalize.js";

export const WIDGET_TOKEN_RE = /^[a-zA-Z0-9_-]{8,64}$/;

// Disallow angle brackets and Unicode control/format/line-separator characters.
// eslint-disable-next-line no-control-regex
const UNSAFE_TEXT_RE = /[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
// Allow newlines in introMessage and prefilledMessage while still blocking angle brackets and control chars.
const UNSAFE_MULTILINE_RE = /[<>]/;

export function generateWidgetToken(): string {
  return `cw_${randomBytes(12).toString("hex")}`;
}

function cleanSingleLine(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const trimmed = v.normalize("NFKC").trim();
  if (trimmed.length > max || UNSAFE_TEXT_RE.test(trimmed)) return null;
  return trimmed;
}

function cleanMultiLine(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const normalized = v.normalize("NFKC").replace(/\r\n?/g, "\n").trim();
  if (normalized.length > max || UNSAFE_MULTILINE_RE.test(normalized)) return null;
  // Strip C0 controls except newline/tab.
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if ((code < 32 && code !== 10 && code !== 9) || code === 127) return null;
  }
  return normalized;
}

function parseSpacing(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isInteger(v)) return null;
  if (v < CHAT_WIDGET_LIMITS.spacingMin || v > CHAT_WIDGET_LIMITS.spacingMax) return null;
  return v;
}

export function validateChatWidgetInput(
  raw: unknown
): { ok: true; value: ChatWidgetUpdateInput } | { ok: false; field: string; message: string } {
  const fail = (field: string, message: string) => ({ ok: false as const, field, message });
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return fail("body", "Widget settings are required");
  }
  const o = raw as Record<string, unknown>;

  if (typeof o["isActive"] !== "boolean") return fail("isActive", "isActive must be true or false");

  const formFactor = o["formFactor"];
  if (typeof formFactor !== "string" || !(WIDGET_FORM_FACTORS as readonly string[]).includes(formFactor)) {
    return fail("formFactor", "Choose either full or mini button style");
  }

  const buttonText = cleanSingleLine(o["buttonText"], CHAT_WIDGET_LIMITS.buttonTextMax);
  if (buttonText === null || (formFactor === "full" && buttonText.length < 1)) {
    return fail("buttonText", `Button text must be 1 to ${CHAT_WIDGET_LIMITS.buttonTextMax} characters without < or >`);
  }

  if (!isWidgetHexColor(o["colorFrom"])) return fail("colorFrom", "Pick a valid 6-digit hex color");
  if (!isWidgetHexColor(o["colorTo"])) return fail("colorTo", "Pick a valid 6-digit hex color");

  const imagePreset = o["imagePreset"];
  if (typeof imagePreset !== "string" || !(WIDGET_IMAGE_PRESETS as readonly string[]).includes(imagePreset)) {
    return fail("imagePreset", "Unknown messenger image selection");
  }

  const greeting = cleanSingleLine(o["greeting"], CHAT_WIDGET_LIMITS.greetingMax);
  if (greeting === null || greeting.length < 1) {
    return fail("greeting", `Greeting must be 1 to ${CHAT_WIDGET_LIMITS.greetingMax} characters without < or >`);
  }

  const rawSubtitle = o["headerSubtitle"] === undefined ? "" : o["headerSubtitle"];
  const headerSubtitle = cleanSingleLine(rawSubtitle, CHAT_WIDGET_LIMITS.headerSubtitleMax);
  if (headerSubtitle === null) {
    return fail("headerSubtitle", `Header subtitle must be at most ${CHAT_WIDGET_LIMITS.headerSubtitleMax} characters without < or >`);
  }

  const introMessage = cleanMultiLine(o["introMessage"], CHAT_WIDGET_LIMITS.introMessageMax);
  if (introMessage === null) {
    return fail("introMessage", `Intro message must be at most ${CHAT_WIDGET_LIMITS.introMessageMax} characters without < or >`);
  }

  const rawCta = o["ctaText"] === undefined ? CHAT_WIDGET_DEFAULTS.ctaText : o["ctaText"];
  const ctaText = cleanSingleLine(rawCta, CHAT_WIDGET_LIMITS.ctaTextMax);
  if (ctaText === null || ctaText.length < 1) {
    return fail("ctaText", `Button label must be 1 to ${CHAT_WIDGET_LIMITS.ctaTextMax} characters without < or >`);
  }

  const hidePoweredBy = o["hidePoweredBy"] === undefined ? false : o["hidePoweredBy"];
  if (typeof hidePoweredBy !== "boolean") {
    return fail("hidePoweredBy", "hidePoweredBy must be true or false");
  }

  const desktopPosition = o["desktopPosition"];
  if (typeof desktopPosition !== "string" || !(WIDGET_POSITIONS as readonly string[]).includes(desktopPosition)) {
    return fail("desktopPosition", "Desktop position must be left or right");
  }
  const mobilePosition = o["mobilePosition"];
  if (typeof mobilePosition !== "string" || !(WIDGET_POSITIONS as readonly string[]).includes(mobilePosition)) {
    return fail("mobilePosition", "Mobile position must be left or right");
  }

  const desktopSideSpacing = parseSpacing(o["desktopSideSpacing"]);
  if (desktopSideSpacing === null) return fail("desktopSideSpacing", "Desktop side spacing must be 0 to 200 px");
  const desktopBottomSpacing = parseSpacing(o["desktopBottomSpacing"]);
  if (desktopBottomSpacing === null) return fail("desktopBottomSpacing", "Desktop bottom spacing must be 0 to 200 px");
  const mobileSideSpacing = parseSpacing(o["mobileSideSpacing"]);
  if (mobileSideSpacing === null) return fail("mobileSideSpacing", "Mobile side spacing must be 0 to 200 px");
  const mobileBottomSpacing = parseSpacing(o["mobileBottomSpacing"]);
  if (mobileBottomSpacing === null) return fail("mobileBottomSpacing", "Mobile bottom spacing must be 0 to 200 px");

  const rawPhone = typeof o["phoneNumber"] === "string" ? o["phoneNumber"].trim() : "";
  const normalizedPhone = rawPhone ? normalizeFullPhone(rawPhone) : null;
  if (!normalizedPhone) {
    return fail("phoneNumber", "Enter a valid WhatsApp phone number including country code");
  }

  const prefilledMessage = cleanMultiLine(o["prefilledMessage"], CHAT_WIDGET_LIMITS.prefilledMessageMax);
  if (prefilledMessage === null) {
    return fail("prefilledMessage", `Pre-filled message must be at most ${CHAT_WIDGET_LIMITS.prefilledMessageMax} characters without < or >`);
  }

  return {
    ok: true,
    value: {
      isActive: o["isActive"],
      formFactor: formFactor as WidgetFormFactor,
      buttonText: buttonText || CHAT_WIDGET_DEFAULTS.buttonText,
      colorFrom: o["colorFrom"].trim().toLowerCase(),
      colorTo: o["colorTo"].trim().toLowerCase(),
      imagePreset: imagePreset as WidgetImagePreset,
      greeting,
      headerSubtitle,
      introMessage,
      ctaText,
      hidePoweredBy,
      desktopPosition: desktopPosition as WidgetPosition,
      desktopSideSpacing,
      desktopBottomSpacing,
      mobilePosition: mobilePosition as WidgetPosition,
      mobileSideSpacing,
      mobileBottomSpacing,
      phoneNumber: normalizedPhone,
      prefilledMessage,
    },
  };
}

export interface ChatWidgetRow {
  token: string;
  isActive: boolean;
  formFactor: string;
  buttonText: string;
  colorFrom: string;
  colorTo: string;
  imagePreset: string;
  customImageUrl: string | null;
  greeting: string;
  headerSubtitle: string;
  introMessage: string;
  ctaText: string;
  hidePoweredBy: boolean;
  desktopPosition: string;
  desktopSideSpacing: number;
  desktopBottomSpacing: number;
  mobilePosition: string;
  mobileSideSpacing: number;
  mobileBottomSpacing: number;
  phoneNumber: string;
  prefilledMessage: string;
}

export function toChatWidgetConfig(
  row: ChatWidgetRow | null,
  connectedPhoneNumber: string | null
): ChatWidgetConfig {
  if (!row) {
    return {
      ...CHAT_WIDGET_DEFAULTS,
      token: null,
      hasSaved: false,
      phoneNumber: connectedPhoneNumber ?? "",
      connectedPhoneNumber,
    };
  }
  return {
    token: row.token,
    hasSaved: true,
    isActive: row.isActive,
    formFactor: (WIDGET_FORM_FACTORS as readonly string[]).includes(row.formFactor)
      ? (row.formFactor as WidgetFormFactor)
      : CHAT_WIDGET_DEFAULTS.formFactor,
    buttonText: row.buttonText,
    colorFrom: row.colorFrom,
    colorTo: row.colorTo,
    imagePreset: (WIDGET_IMAGE_PRESETS as readonly string[]).includes(row.imagePreset)
      ? (row.imagePreset as WidgetImagePreset)
      : CHAT_WIDGET_DEFAULTS.imagePreset,
    customImageUrl: row.customImageUrl,
    greeting: row.greeting,
    headerSubtitle: row.headerSubtitle,
    introMessage: row.introMessage,
    ctaText: row.ctaText,
    hidePoweredBy: row.hidePoweredBy,
    desktopPosition: row.desktopPosition === "left" ? "left" : "right",
    desktopSideSpacing: row.desktopSideSpacing,
    desktopBottomSpacing: row.desktopBottomSpacing,
    mobilePosition: row.mobilePosition === "left" ? "left" : "right",
    mobileSideSpacing: row.mobileSideSpacing,
    mobileBottomSpacing: row.mobileBottomSpacing,
    phoneNumber: row.phoneNumber,
    prefilledMessage: row.prefilledMessage,
    connectedPhoneNumber,
  };
}

export function toPublicChatWidgetConfig(
  row: ChatWidgetRow,
  poweredBy: string | null,
  customImageUrl: string | null
): PublicChatWidgetConfig {
  const cfg = toChatWidgetConfig(row, null);
  return {
    formFactor: cfg.formFactor,
    buttonText: cfg.buttonText,
    colorFrom: cfg.colorFrom,
    colorTo: cfg.colorTo,
    imagePreset: cfg.imagePreset === "custom" && !customImageUrl ? "none" : cfg.imagePreset,
    customImageUrl,
    greeting: cfg.greeting,
    headerSubtitle: cfg.headerSubtitle,
    introMessage: cfg.introMessage,
    ctaText: cfg.ctaText,
    desktopPosition: cfg.desktopPosition,
    desktopSideSpacing: cfg.desktopSideSpacing,
    desktopBottomSpacing: cfg.desktopBottomSpacing,
    mobilePosition: cfg.mobilePosition,
    mobileSideSpacing: cfg.mobileSideSpacing,
    mobileBottomSpacing: cfg.mobileBottomSpacing,
    phoneNumber: cfg.phoneNumber,
    prefilledMessage: cfg.prefilledMessage,
    poweredBy,
  };
}
