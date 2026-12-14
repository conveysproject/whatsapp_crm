"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { NewBadge } from "@/components/ui/NewBadge";
import {
  ChatWidgetApiError,
  deleteChatWidgetImage,
  fetchChatWidget,
  formFromWidgetConfig,
  regenerateChatWidgetToken,
  saveChatWidget,
  uploadChatWidgetImage,
  validateChatWidgetForm,
  type ChatWidgetFormErrors,
  type ChatWidgetFormValues,
} from "@/lib/chat-widget";
import type { ChatWidgetConfig } from "@WBMSG/shared";
import { ChatWidgetCustomizeForm } from "./ChatWidgetCustomizeForm";
import { ChatWidgetInstallTab } from "./ChatWidgetInstallTab";
import { ChatWidgetPreview } from "./ChatWidgetPreview";

export const CHAT_WIDGET_QUERY_KEY = ["chat-widget"] as const;

export function ChatWidgetSettings(): JSX.Element {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: CHAT_WIDGET_QUERY_KEY,
    queryFn: fetchChatWidget,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  const [tab, setTab] = useState<"customize" | "install">("customize");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [values, setValues] = useState<ChatWidgetFormValues | null>(null);
  const [errors, setErrors] = useState<ChatWidgetFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [origin, setOrigin] = useState("https://your-crm-domain.com");
  const seeded = useRef(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (data && !seeded.current) {
      seeded.current = true;
      setValues(formFromWidgetConfig(data));
    }
  }, [data]);

  if (isLoading || (data && !values)) {
    return <div className="py-12 text-center text-sm text-gray-400">Loading widget settings…</div>;
  }
  if (!data || !values) {
    return (
      <div className="py-12 text-center text-sm text-red-600">
        Could not load your chat widget settings. Please reload the page.
      </div>
    );
  }

  function updateValues(patch: Partial<ChatWidgetFormValues>) {
    setValues((prev) => (prev ? { ...prev, ...patch } : prev));
    const cleared = { ...errors };
    for (const k of Object.keys(patch) as Array<keyof ChatWidgetFormValues>) {
      delete cleared[k];
    }
    setErrors(cleared);
    setFormError(null);
  }

  async function handleSave() {
    if (!values || saving) return;
    const found = validateChatWidgetForm(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    try {
      const saved = await saveChatWidget(values);
      qc.setQueryData<ChatWidgetConfig>(CHAT_WIDGET_QUERY_KEY, saved);
      setValues(formFromWidgetConfig(saved));
      toast.success("Chat widget saved and live");
    } catch (err) {
      if (err instanceof ChatWidgetApiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setFormError(err instanceof Error ? err.message : "Could not save widget settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadImage(file: File) {
    setUploading(true);
    try {
      const updated = await uploadChatWidgetImage(file);
      qc.setQueryData<ChatWidgetConfig>(CHAT_WIDGET_QUERY_KEY, updated);
      setValues((prev) => (prev ? { ...prev, imagePreset: "custom" } : prev));
      toast.success("Widget image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteImage() {
    setUploading(true);
    try {
      const updated = await deleteChatWidgetImage();
      qc.setQueryData<ChatWidgetConfig>(CHAT_WIDGET_QUERY_KEY, updated);
      setValues((prev) =>
        prev && prev.imagePreset === "custom" ? { ...prev, imagePreset: "none" } : prev
      );
      toast.success("Custom image removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove image");
    } finally {
      setUploading(false);
    }
  }

  async function handleRegenerateToken() {
    setRegenerating(true);
    try {
      const updated = await regenerateChatWidgetToken();
      qc.setQueryData<ChatWidgetConfig>(CHAT_WIDGET_QUERY_KEY, updated);
      toast.success("Widget token rotated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not rotate token");
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-gray-900">WhatsApp Chat Widget</h1>
            <NewBadge />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Customize a floating WhatsApp button and embed it on your website to route visitors straight into your Shared
            Team Inbox.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => setTab("customize")}
            className={`rounded-lg px-4 py-1.5 transition-colors ${
              tab === "customize" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Customize
          </button>
          <button
            type="button"
            onClick={() => setTab("install")}
            className={`rounded-lg px-4 py-1.5 transition-colors ${
              tab === "install" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Install
          </button>
        </div>
      </div>

      {isError && (
        <p role="status" className="text-xs text-amber-700">
          Could not refresh widget settings. Showing last loaded values.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          {tab === "customize" ? (
            <ChatWidgetCustomizeForm
              values={values}
              errors={errors}
              formError={formError}
              saving={saving}
              uploading={uploading}
              customImageUrl={data.customImageUrl}
              connectedPhoneNumber={data.connectedPhoneNumber}
              onChange={updateValues}
              onDeviceFocus={setDevice}
              onUploadImage={(file) => {
                void handleUploadImage(file);
              }}
              onDeleteImage={() => {
                void handleDeleteImage();
              }}
              onSave={() => {
                void handleSave();
              }}
            />
          ) : (
            <ChatWidgetInstallTab
              hasSaved={data.hasSaved}
              token={data.token}
              origin={origin}
              regenerating={regenerating}
              onGoCustomize={() => setTab("customize")}
              onRegenerateToken={() => {
                void handleRegenerateToken();
              }}
            />
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <ChatWidgetPreview
            values={values}
            customImageUrl={data.customImageUrl}
            device={device}
            onDeviceChange={setDevice}
          />
        </div>
      </div>
    </div>
  );
}
