"use client";

import { useRef, useState, type JSX, type ReactNode } from "react";
import {
  CHAT_WIDGET_LIMITS,
  WIDGET_COLOR_PRESETS,
  type WidgetImagePreset,
} from "@WBMSG/shared";
import { preCheckWidgetImage, type ChatWidgetFormErrors, type ChatWidgetFormValues } from "@/lib/chat-widget";
import { WhatsAppGlyph, WidgetIllustration } from "./WidgetIllustrations";

type SectionId = "style" | "image" | "welcome" | "position" | "number";

const IMAGE_CARDS: Array<{ id: Exclude<WidgetImagePreset, "custom">; label: string }> = [
  { id: "none", label: "None" },
  { id: "support", label: "Support" },
  { id: "team", label: "Team" },
  { id: "finance", label: "Finance" },
  { id: "store", label: "Store" },
];

export interface ChatWidgetCustomizeFormProps {
  values: ChatWidgetFormValues;
  errors: ChatWidgetFormErrors;
  formError: string | null;
  saving: boolean;
  uploading: boolean;
  customImageUrl: string | null;
  connectedPhoneNumber: string | null;
  onChange: (patch: Partial<ChatWidgetFormValues>) => void;
  onDeviceFocus: (device: "desktop" | "mobile") => void;
  onUploadImage: (file: File) => void;
  onDeleteImage: () => void;
  onSave: () => void;
}

function Accordion({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
      >
        <div>
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
        <span className={`text-sm text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && <div className="border-t border-gray-100 p-4 space-y-4">{children}</div>}
    </div>
  );
}

export function ChatWidgetCustomizeForm({
  values,
  errors,
  formError,
  saving,
  uploading,
  customImageUrl,
  connectedPhoneNumber,
  onChange,
  onDeviceFocus,
  onUploadImage,
  onDeleteImage,
  onSave,
}: ChatWidgetCustomizeFormProps): JSX.Element {
  const [openSection, setOpenSection] = useState<SectionId | null>("style");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggle = (id: SectionId) => setOpenSection((cur) => (cur === id ? null : id));
  const gradient = `linear-gradient(135deg, ${values.colorFrom} 0%, ${values.colorTo} 100%)`;

  function handleFileChange(file: File | undefined) {
    if (!file) return;
    const problem = preCheckWidgetImage({ type: file.type, size: file.size });
    if (problem) {
      setUploadError(problem);
      return;
    }
    setUploadError(null);
    onUploadImage(file);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
      className="space-y-3"
    >
      {/* 1. Button style & colors */}
      <Accordion
        title="1. Style your WhatsApp chat button"
        subtitle="Pick a button style, label, and brand color"
        open={openSection === "style"}
        onToggle={() => toggle("style")}
      >
        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-700">Button Type</p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onChange({ formFactor: "full" })}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
                values.formFactor === "full" ? "border-brand-500 bg-brand-50/40" : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span
                className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
                style={{ background: gradient }}
              >
                <WhatsAppGlyph className="w-4 h-4" />
                <span>{values.buttonText || "Chat with us"}</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChange({ formFactor: "mini" })}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
                values.formFactor === "mini" ? "border-brand-500 bg-brand-50/40" : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white"
                style={{ background: gradient }}
              >
                <WhatsAppGlyph className="w-5 h-5" />
              </span>
              <span className="text-xs text-gray-600">Icon only</span>
            </button>
          </div>
        </div>

        {values.formFactor === "full" && (
          <div className="space-y-1">
            <label htmlFor="cw-button-text" className="block text-xs font-medium text-gray-700">
              Button Text
            </label>
            <input
              id="cw-button-text"
              type="text"
              maxLength={CHAT_WIDGET_LIMITS.buttonTextMax}
              value={values.buttonText}
              onChange={(e) => onChange({ buttonText: e.target.value })}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
            {errors.buttonText && <p className="text-xs text-red-600">{errors.buttonText}</p>}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-700">Button Color</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {WIDGET_COLOR_PRESETS.map((p) => {
              const selected =
                values.colorFrom.toLowerCase() === p.from && values.colorTo.toLowerCase() === p.to;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ colorFrom: p.from, colorTo: p.to })}
                  className={`flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    selected ? "border-brand-600 bg-brand-50 font-medium text-gray-900" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-full"
                    style={{ background: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
                  />
                  <span className="truncate">{p.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs text-gray-600">
              <span>Start</span>
              <input
                type="color"
                value={values.colorFrom}
                onChange={(e) => onChange({ colorFrom: e.target.value.toLowerCase() })}
                className="h-7 w-9 cursor-pointer rounded border border-gray-200 bg-white p-0.5"
              />
              <span className="font-mono text-[11px]">{values.colorFrom}</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-600">
              <span>End</span>
              <input
                type="color"
                value={values.colorTo}
                onChange={(e) => onChange({ colorTo: e.target.value.toLowerCase() })}
                className="h-7 w-9 cursor-pointer rounded border border-gray-200 bg-white p-0.5"
              />
              <span className="font-mono text-[11px]">{values.colorTo}</span>
            </label>
          </div>
          {(errors.colorFrom || errors.colorTo) && (
            <p className="text-xs text-red-600">{errors.colorFrom ?? errors.colorTo}</p>
          )}
        </div>
      </Accordion>

      {/* 2. Design your messenger */}
      <Accordion
        title="2. Design your messenger"
        subtitle="Choose an illustration or upload your business logo"
        open={openSection === "image"}
        onToggle={() => toggle("image")}
      >
        <div className="grid grid-cols-3 gap-2.5">
          {IMAGE_CARDS.map((card) => {
            const active = values.imagePreset === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onChange({ imagePreset: card.id })}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs transition-colors ${
                  active ? "border-brand-600 bg-brand-50/40 font-medium text-gray-900" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {card.id === "none" ? (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-300 text-lg text-gray-400">
                    ⊘
                  </span>
                ) : (
                  <WidgetIllustration preset={card.id} className="w-20 h-12" />
                )}
                <span>{card.label}</span>
              </button>
            );
          })}

          <div
            className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs ${
              values.imagePreset === "custom" ? "border-brand-600 bg-brand-50/40" : "border-gray-200"
            }`}
          >
            {customImageUrl ? (
              <>
                <button type="button" onClick={() => onChange({ imagePreset: "custom" })} className="focus:outline-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={customImageUrl} alt="Custom upload" className="h-12 w-12 rounded-lg object-cover border" />
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="text-[11px] font-medium text-brand-700 hover:underline"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteImage}
                    disabled={uploading}
                    className="text-[11px] text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex flex-col items-center gap-1 text-gray-600 hover:text-gray-900"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-base">+</span>
                <span>{uploading ? "Uploading…" : "Custom Image"}</span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                handleFileChange(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}

        <label className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs cursor-pointer">
          <div>
            <p className="font-medium text-gray-800">Hide &ldquo;Powered by&rdquo; footer</p>
            <p className="text-[11px] text-gray-500">Keep the popup card clean without a footer credit</p>
          </div>
          <input
            type="checkbox"
            checked={values.hidePoweredBy}
            onChange={(e) => onChange({ hidePoweredBy: e.target.checked })}
            className="h-4 w-4 accent-brand-600"
          />
        </label>
      </Accordion>

      {/* 3. Set your welcome message */}
      <Accordion
        title="3. Set your welcome message"
        subtitle="Greet visitors when they open the messenger card"
        open={openSection === "welcome"}
        onToggle={() => toggle("welcome")}
      >
        <div className="space-y-1">
          <label htmlFor="cw-greeting" className="block text-xs font-medium text-gray-700">
            Greetings
          </label>
          <input
            id="cw-greeting"
            type="text"
            maxLength={CHAT_WIDGET_LIMITS.greetingMax}
            value={values.greeting}
            onChange={(e) => onChange({ greeting: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.greeting && <p className="text-xs text-red-600">{errors.greeting}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="cw-subtitle" className="block text-xs font-medium text-gray-700">
            Header Subtitle <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input
            id="cw-subtitle"
            type="text"
            maxLength={CHAT_WIDGET_LIMITS.headerSubtitleMax}
            placeholder="e.g. Replies quickly on WhatsApp"
            value={values.headerSubtitle}
            onChange={(e) => onChange({ headerSubtitle: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.headerSubtitle && <p className="text-xs text-red-600">{errors.headerSubtitle}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="cw-intro" className="block text-xs font-medium text-gray-700">
            Intro Message
          </label>
          <textarea
            id="cw-intro"
            rows={3}
            maxLength={CHAT_WIDGET_LIMITS.introMessageMax}
            value={values.introMessage}
            onChange={(e) => onChange({ introMessage: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.introMessage && <p className="text-xs text-red-600">{errors.introMessage}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="cw-cta-text" className="block text-xs font-medium text-gray-700">
            Start Chat Button Label
          </label>
          <input
            id="cw-cta-text"
            type="text"
            maxLength={CHAT_WIDGET_LIMITS.ctaTextMax}
            placeholder="Start Chat"
            value={values.ctaText}
            onChange={(e) => onChange({ ctaText: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.ctaText && <p className="text-xs text-red-600">{errors.ctaText}</p>}
        </div>
      </Accordion>

      {/* 4. Position & spacing */}
      <Accordion
        title="4. Set your chat button position"
        subtitle="Adjust position and spacing for desktop and mobile"
        open={openSection === "position"}
        onToggle={() => toggle("position")}
      >
        <div className="space-y-3 rounded-lg border border-gray-100 bg-gray-50/70 p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-800">Desktop Launcher</p>
            <button
              type="button"
              onClick={() => onDeviceFocus("desktop")}
              className="text-[11px] font-medium text-brand-700 hover:underline"
            >
              Preview desktop
            </button>
          </div>
          <div className="flex gap-4 text-xs">
            {(["left", "right"] as const).map((side) => (
              <label key={side} className="inline-flex items-center gap-1.5 cursor-pointer capitalize">
                <input
                  type="radio"
                  name="desktopPosition"
                  checked={values.desktopPosition === side}
                  onChange={() => {
                    onDeviceFocus("desktop");
                    onChange({ desktopPosition: side });
                  }}
                />
                <span>{side}</span>
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-gray-600">
              <span>Side Spacing (px)</span>
              <input
                type="number"
                min={0}
                max={200}
                value={values.desktopSideSpacing}
                onChange={(e) => onChange({ desktopSideSpacing: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900"
              />
            </label>
            <label className="space-y-1 text-xs text-gray-600">
              <span>Bottom Spacing (px)</span>
              <input
                type="number"
                min={0}
                max={200}
                value={values.desktopBottomSpacing}
                onChange={(e) => onChange({ desktopBottomSpacing: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900"
              />
            </label>
          </div>
          {(errors.desktopSideSpacing || errors.desktopBottomSpacing) && (
            <p className="text-xs text-red-600">{errors.desktopSideSpacing ?? errors.desktopBottomSpacing}</p>
          )}
        </div>

        <div className="space-y-3 rounded-lg border border-gray-100 bg-gray-50/70 p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-800">Mobile Launcher</p>
            <button
              type="button"
              onClick={() => onDeviceFocus("mobile")}
              className="text-[11px] font-medium text-brand-700 hover:underline"
            >
              Preview mobile
            </button>
          </div>
          <div className="flex gap-4 text-xs">
            {(["left", "right"] as const).map((side) => (
              <label key={side} className="inline-flex items-center gap-1.5 cursor-pointer capitalize">
                <input
                  type="radio"
                  name="mobilePosition"
                  checked={values.mobilePosition === side}
                  onChange={() => {
                    onDeviceFocus("mobile");
                    onChange({ mobilePosition: side });
                  }}
                />
                <span>{side}</span>
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-gray-600">
              <span>Side Spacing (px)</span>
              <input
                type="number"
                min={0}
                max={200}
                value={values.mobileSideSpacing}
                onChange={(e) => onChange({ mobileSideSpacing: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900"
              />
            </label>
            <label className="space-y-1 text-xs text-gray-600">
              <span>Bottom Spacing (px)</span>
              <input
                type="number"
                min={0}
                max={200}
                value={values.mobileBottomSpacing}
                onChange={(e) => onChange({ mobileBottomSpacing: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900"
              />
            </label>
          </div>
          {(errors.mobileSideSpacing || errors.mobileBottomSpacing) && (
            <p className="text-xs text-red-600">{errors.mobileSideSpacing ?? errors.mobileBottomSpacing}</p>
          )}
        </div>
      </Accordion>

      {/* 5. WhatsApp number & trigger */}
      <Accordion
        title="5. Configure your WhatsApp number"
        subtitle="Connect the number and pre-filled first message"
        open={openSection === "number"}
        onToggle={() => toggle("number")}
      >
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="cw-phone" className="block text-xs font-medium text-gray-700">
              WhatsApp Number (with country code)
            </label>
            {connectedPhoneNumber && values.phoneNumber.replace(/\D/g, "") !== connectedPhoneNumber && (
              <button
                type="button"
                onClick={() => onChange({ phoneNumber: connectedPhoneNumber })}
                className="text-[11px] font-medium text-brand-700 hover:underline"
              >
                Use connected (+{connectedPhoneNumber})
              </button>
            )}
          </div>
          <input
            id="cw-phone"
            type="text"
            placeholder="+919907072035"
            value={values.phoneNumber}
            onChange={(e) => onChange({ phoneNumber: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.phoneNumber && <p className="text-xs text-red-600">{errors.phoneNumber}</p>}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="cw-prefill" className="block text-xs font-medium text-gray-700">
              Pre-filled Message
            </label>
            <div className="flex gap-1.5">
              {["{pageTitle}", "{pageUrl}"].map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() =>
                    onChange({
                      prefilledMessage: values.prefilledMessage
                        ? `${values.prefilledMessage} ${tok}`
                        : tok,
                    })
                  }
                  className="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] font-mono text-gray-600 hover:bg-gray-50"
                >
                  + {tok}
                </button>
              ))}
            </div>
          </div>
          <textarea
            id="cw-prefill"
            rows={2}
            maxLength={CHAT_WIDGET_LIMITS.prefilledMessageMax}
            value={values.prefilledMessage}
            onChange={(e) => onChange({ prefilledMessage: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <p className="text-[11px] text-gray-400">
            Optional placeholders: <code>{"{pageTitle}"}</code> and <code>{"{pageUrl}"}</code> auto-fill the current page.
          </p>
          {errors.prefilledMessage && <p className="text-xs text-red-600">{errors.prefilledMessage}</p>}
        </div>

        <label className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2.5 text-sm cursor-pointer">
          <div>
            <p className="font-medium text-gray-800">Widget Status</p>
            <p className="text-xs text-gray-500">Show this chat widget on websites where it is embedded</p>
          </div>
          <input
            type="checkbox"
            checked={values.isActive}
            onChange={(e) => onChange({ isActive: e.target.checked })}
            className="h-4 w-4 accent-brand-600"
          />
        </label>
      </Accordion>

      {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>}

      <div className="flex items-center justify-end pt-1">
        <button
          type="submit"
          disabled={saving || uploading}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save and Set Live"}
        </button>
      </div>
    </form>
  );
}
