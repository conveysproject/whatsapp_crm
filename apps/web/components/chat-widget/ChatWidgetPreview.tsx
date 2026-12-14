"use client";

import { useEffect, useState, type JSX } from "react";
import { buildWhatsAppChatUrl, resolveWidgetMessageTemplate } from "@WBMSG/shared";
import { useBrand } from "@/hooks/useBrand";
import type { ChatWidgetFormValues } from "@/lib/chat-widget";
import { WhatsAppGlyph, WidgetIllustration } from "./WidgetIllustrations";

export interface ChatWidgetPreviewProps {
  values: ChatWidgetFormValues;
  customImageUrl: string | null;
  device: "desktop" | "mobile";
  onDeviceChange: (device: "desktop" | "mobile") => void;
}

export function ChatWidgetPreview({
  values,
  customImageUrl,
  device,
  onDeviceChange,
}: ChatWidgetPreviewProps): JSX.Element {
  const brand = useBrand();
  const [open, setOpen] = useState(true);
  const [draftMsg, setDraftMsg] = useState(values.prefilledMessage);

  useEffect(() => {
    setDraftMsg(values.prefilledMessage);
  }, [values.prefilledMessage]);

  const isMobile = device === "mobile";
  const pos = isMobile ? values.mobilePosition : values.desktopPosition;
  const rawSide = isMobile ? values.mobileSideSpacing : values.desktopSideSpacing;
  const rawBottom = isMobile ? values.mobileBottomSpacing : values.desktopBottomSpacing;
  const sidePx = Math.min(Math.max(rawSide, 0), 40);
  const bottomPx = Math.min(Math.max(rawBottom, 0), 40);
  const gradient = `linear-gradient(135deg, ${values.colorFrom} 0%, ${values.colorTo} 100%)`;
  const waHref = buildWhatsAppChatUrl(
    values.phoneNumber,
    resolveWidgetMessageTemplate(draftMsg, "https://your-website.com", "Home")
  );

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Live Preview</h2>
          <p className="text-xs text-gray-500">Click the launcher to toggle the messenger card.</p>
        </div>
        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => onDeviceChange("desktop")}
            className={`rounded-md px-3 py-1 transition-colors ${
              device === "desktop" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Desktop
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange("mobile")}
            className={`rounded-md px-3 py-1 transition-colors ${
              device === "mobile" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Mobile
          </button>
        </div>
      </div>

      <div className="flex justify-center">
        <div
          className={[
            "relative overflow-hidden border border-gray-200 bg-gradient-to-b from-slate-50 to-slate-100 transition-all",
            isMobile ? "w-[330px] h-[540px] rounded-[28px] border-[6px] border-gray-800" : "w-full h-[500px] rounded-xl",
          ].join(" ")}
        >
          {/* Mock website backdrop */}
          <div className="flex items-center gap-1.5 border-b border-gray-200/80 bg-white/80 px-3 py-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
            <span className="ml-2 flex-1 truncate rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-400">
              https://your-website.com
            </span>
          </div>
          <div className="p-5 space-y-3 opacity-50 pointer-events-none select-none">
            <div className="h-4 w-1/2 rounded bg-gray-200" />
            <div className="h-3 w-3/4 rounded bg-gray-200" />
            <div className="h-3 w-2/3 rounded bg-gray-200" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="h-20 rounded-lg bg-white border border-gray-200" />
              <div className="h-20 rounded-lg bg-white border border-gray-200" />
            </div>
          </div>

          {!values.isActive && (
            <div className="absolute inset-x-4 top-14 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
              Widget is currently paused (hidden on live websites).
            </div>
          )}

          {/* Positioned Widget */}
          <div
            className={`absolute flex flex-col gap-2.5 ${pos === "left" ? "items-start" : "items-end"}`}
            style={{
              bottom: `${bottomPx}px`,
              left: pos === "left" ? `${sidePx}px` : undefined,
              right: pos === "right" ? `${sidePx}px` : undefined,
            }}
          >
            {open && (
              <div className="w-[280px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                <div
                  className="flex items-start justify-between gap-2 px-4 py-3 text-white"
                  style={{ background: gradient }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-snug break-words">{values.greeting || "Hi there!"}</p>
                    {values.headerSubtitle.trim() && (
                      <p className="mt-0.5 text-[11px] leading-snug text-white/90 break-words">
                        {values.headerSubtitle}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close preview card"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm text-white hover:bg-white/30"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-3 p-3.5">
                  {values.imagePreset === "custom" && customImageUrl && (
                    <div className="flex justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={customImageUrl}
                        alt="Messenger avatar"
                        className="h-14 w-14 rounded-xl border border-gray-200 object-cover"
                      />
                    </div>
                  )}
                  {values.imagePreset !== "none" && values.imagePreset !== "custom" && (
                    <div className="flex justify-center">
                      <WidgetIllustration preset={values.imagePreset} className="w-24 h-14" />
                    </div>
                  )}

                  {values.introMessage.trim() && (
                    <p className="whitespace-pre-line text-xs leading-relaxed text-gray-600 break-words">
                      {values.introMessage}
                    </p>
                  )}

                  <textarea
                    rows={2}
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    aria-label="Preview message"
                    className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2 text-xs text-gray-900 focus:border-brand-500 focus:bg-white focus:outline-none"
                  />

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                    style={{ background: gradient }}
                  >
                    <WhatsAppGlyph className="w-4 h-4" />
                    <span>{values.ctaText.trim() || "Start Chat"}</span>
                  </a>
                </div>

                {!(values.hidePoweredBy || brand.hidePoweredBy) && (
                  <div className="pb-2.5 text-center text-[10px] text-gray-400">Powered by {brand.name}</div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle widget preview"
              className={[
                "inline-flex items-center justify-center text-white shadow-lg transition-transform hover:scale-[1.02]",
                values.formFactor === "mini"
                  ? "h-12 w-12 rounded-full"
                  : "h-11 gap-2 rounded-full px-4 text-sm font-semibold",
              ].join(" ")}
              style={{ background: gradient }}
            >
              <WhatsAppGlyph className={values.formFactor === "mini" ? "w-6 h-6" : "w-5 h-5"} />
              {values.formFactor === "full" && <span>{values.buttonText || "Chat with us"}</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
