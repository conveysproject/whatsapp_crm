import {
  CHAT_WIDGET_LIMITS,
  WIDGET_FORM_FACTORS,
  WIDGET_IMAGE_PRESETS,
  WIDGET_POSITIONS,
  isWidgetHexColor,
  type ChatWidgetConfig,
  type ChatWidgetUpdateInput,
} from "@WBMSG/shared";

export type ChatWidgetFormValues = ChatWidgetUpdateInput;

export type ChatWidgetFormErrors = Partial<Record<keyof ChatWidgetFormValues, string>>;

export function formFromWidgetConfig(cfg: ChatWidgetConfig): ChatWidgetFormValues {
  return {
    isActive: cfg.isActive,
    formFactor: cfg.formFactor,
    buttonText: cfg.buttonText,
    colorFrom: cfg.colorFrom,
    colorTo: cfg.colorTo,
    imagePreset: cfg.imagePreset,
    greeting: cfg.greeting,
    headerSubtitle: cfg.headerSubtitle,
    introMessage: cfg.introMessage,
    ctaText: cfg.ctaText,
    hidePoweredBy: cfg.hidePoweredBy,
    desktopPosition: cfg.desktopPosition,
    desktopSideSpacing: cfg.desktopSideSpacing,
    desktopBottomSpacing: cfg.desktopBottomSpacing,
    mobilePosition: cfg.mobilePosition,
    mobileSideSpacing: cfg.mobileSideSpacing,
    mobileBottomSpacing: cfg.mobileBottomSpacing,
    phoneNumber: cfg.phoneNumber,
    prefilledMessage: cfg.prefilledMessage,
  };
}

export function validateChatWidgetForm(v: ChatWidgetFormValues): ChatWidgetFormErrors {
  const errs: ChatWidgetFormErrors = {};

  if (!WIDGET_FORM_FACTORS.includes(v.formFactor)) {
    errs.formFactor = "Select a button style.";
  }

  const btn = v.buttonText.trim();
  if (v.formFactor === "full" && (btn.length < 1 || btn.length > CHAT_WIDGET_LIMITS.buttonTextMax)) {
    errs.buttonText = `Enter 1 to ${CHAT_WIDGET_LIMITS.buttonTextMax} characters.`;
  } else if (btn.length > CHAT_WIDGET_LIMITS.buttonTextMax) {
    errs.buttonText = `Keep button text within ${CHAT_WIDGET_LIMITS.buttonTextMax} characters.`;
  } else if (/[<>]/.test(btn)) {
    errs.buttonText = "Angle brackets (< or >) are not allowed.";
  }

  if (!isWidgetHexColor(v.colorFrom)) errs.colorFrom = "Enter a valid #RRGGBB color.";
  if (!isWidgetHexColor(v.colorTo)) errs.colorTo = "Enter a valid #RRGGBB color.";

  if (!WIDGET_IMAGE_PRESETS.includes(v.imagePreset)) {
    errs.imagePreset = "Select an image option.";
  }

  const greeting = v.greeting.trim();
  if (greeting.length < 1 || greeting.length > CHAT_WIDGET_LIMITS.greetingMax) {
    errs.greeting = `Enter 1 to ${CHAT_WIDGET_LIMITS.greetingMax} characters.`;
  } else if (/[<>]/.test(greeting)) {
    errs.greeting = "Angle brackets (< or >) are not allowed.";
  }

  if (v.headerSubtitle.trim().length > CHAT_WIDGET_LIMITS.headerSubtitleMax) {
    errs.headerSubtitle = `Keep header subtitle within ${CHAT_WIDGET_LIMITS.headerSubtitleMax} characters.`;
  } else if (/[<>]/.test(v.headerSubtitle)) {
    errs.headerSubtitle = "Angle brackets (< or >) are not allowed.";
  }

  if (v.introMessage.trim().length > CHAT_WIDGET_LIMITS.introMessageMax) {
    errs.introMessage = `Keep intro message within ${CHAT_WIDGET_LIMITS.introMessageMax} characters.`;
  } else if (/[<>]/.test(v.introMessage)) {
    errs.introMessage = "Angle brackets (< or >) are not allowed.";
  }

  const cta = v.ctaText.trim();
  if (cta.length < 1 || cta.length > CHAT_WIDGET_LIMITS.ctaTextMax) {
    errs.ctaText = `Enter 1 to ${CHAT_WIDGET_LIMITS.ctaTextMax} characters.`;
  } else if (/[<>]/.test(cta)) {
    errs.ctaText = "Angle brackets (< or >) are not allowed.";
  }

  if (!WIDGET_POSITIONS.includes(v.desktopPosition)) errs.desktopPosition = "Invalid desktop position.";
  if (!WIDGET_POSITIONS.includes(v.mobilePosition)) errs.mobilePosition = "Invalid mobile position.";

  const spacingFields: Array<
    ["desktopSideSpacing" | "desktopBottomSpacing" | "mobileSideSpacing" | "mobileBottomSpacing", number]
  > = [
    ["desktopSideSpacing", v.desktopSideSpacing],
    ["desktopBottomSpacing", v.desktopBottomSpacing],
    ["mobileSideSpacing", v.mobileSideSpacing],
    ["mobileBottomSpacing", v.mobileBottomSpacing],
  ];
  for (const [key, num] of spacingFields) {
    if (!Number.isInteger(num) || num < CHAT_WIDGET_LIMITS.spacingMin || num > CHAT_WIDGET_LIMITS.spacingMax) {
      errs[key] = `Use a whole number from ${CHAT_WIDGET_LIMITS.spacingMin} to ${CHAT_WIDGET_LIMITS.spacingMax}.`;
    }
  }

  const digits = v.phoneNumber.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    errs.phoneNumber = "Enter a full WhatsApp number with country code (e.g. +919907072035).";
  }

  if (v.prefilledMessage.trim().length > CHAT_WIDGET_LIMITS.prefilledMessageMax) {
    errs.prefilledMessage = `Keep message within ${CHAT_WIDGET_LIMITS.prefilledMessageMax} characters.`;
  } else if (/[<>]/.test(v.prefilledMessage)) {
    errs.prefilledMessage = "Angle brackets (< or >) are not allowed.";
  }

  return errs;
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 1024 * 1024;

export function preCheckWidgetImage(file: { type: string; size: number }): string | null {
  if (file.size <= 0) return "The selected file is empty.";
  if (!IMAGE_TYPES.includes(file.type)) return "Use a PNG, JPEG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Image must be 1 MB or smaller.";
  return null;
}

export function buildWidgetHtmlSnippet(origin: string, token: string): string {
  const cleanOrigin = origin.replace(/\/$/, "");
  return [
    "<script>",
    "  (function(w,d,s,c,r,a,m){",
    "    w['WaWidgetObject']=r;",
    "    w[r]=w[r]||function(){(w[r].q=w[r].q||[]).push(arguments)};",
    "    w[r].l=1*new Date();",
    "    a=d.createElement(s);m=d.getElementsByTagName(s)[0];",
    "    a.async=1;a.src=c;m.parentNode.insertBefore(a,m);",
    `  })(window,document,'script','${cleanOrigin}/widget/v1/widget.js','waWidget');`,
    `  waWidget('init', '${token}');`,
    "</script>",
  ].join("\n");
}

export function buildWidgetOneLineSnippet(origin: string, token: string): string {
  const cleanOrigin = origin.replace(/\/$/, "");
  return `<script async src="${cleanOrigin}/widget/v1/widget.js" data-token="${token}"></script>`;
}

export function buildWidgetNextSnippet(origin: string, token: string): string {
  const cleanOrigin = origin.replace(/\/$/, "");
  return [
    `import Script from "next/script";`,
    "",
    "// Add inside your root layout.tsx:",
    "<Script",
    `  src="${cleanOrigin}/widget/v1/widget.js"`,
    `  data-token="${token}"`,
    `  strategy="afterInteractive"`,
    "/>",
  ].join("\n");
}

export class ChatWidgetApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public field?: string
  ) {
    super(message);
    this.name = "ChatWidgetApiError";
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: { code?: string; message?: string; field?: string };
    } | null;
    throw new ChatWidgetApiError(
      res.status,
      body?.error?.code ?? "ERROR",
      body?.error?.message ?? `Request failed (${res.status})`,
      body?.error?.field
    );
  }
  return (await res.json()) as T;
}

export async function fetchChatWidget(): Promise<ChatWidgetConfig> {
  return (await requestJson<{ data: ChatWidgetConfig }>("/chat-widget", { cache: "no-store" })).data;
}

export async function saveChatWidget(values: ChatWidgetFormValues): Promise<ChatWidgetConfig> {
  return (
    await requestJson<{ data: ChatWidgetConfig }>("/chat-widget", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    })
  ).data;
}

export async function uploadChatWidgetImage(file: File): Promise<ChatWidgetConfig> {
  const form = new FormData();
  form.append("file", file);
  return (
    await requestJson<{ data: ChatWidgetConfig }>("/chat-widget/image", {
      method: "POST",
      body: form,
    })
  ).data;
}

export async function deleteChatWidgetImage(): Promise<ChatWidgetConfig> {
  return (
    await requestJson<{ data: ChatWidgetConfig }>("/chat-widget/image", {
      method: "DELETE",
    })
  ).data;
}

export async function regenerateChatWidgetToken(): Promise<ChatWidgetConfig> {
  return (
    await requestJson<{ data: ChatWidgetConfig }>("/chat-widget/regenerate-token", {
      method: "POST",
    })
  ).data;
}
