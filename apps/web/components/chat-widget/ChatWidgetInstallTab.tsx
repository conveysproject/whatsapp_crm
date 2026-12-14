"use client";

import { useState, type JSX } from "react";
import { CopyButton } from "@/app/(dashboard)/settings/account-details/CopyButton";
import {
  buildWidgetHtmlSnippet,
  buildWidgetNextSnippet,
  buildWidgetOneLineSnippet,
} from "@/lib/chat-widget";

type Platform = "code" | "shopify" | "wordpress";
type CodeFormat = "async" | "oneline" | "nextjs";

export interface ChatWidgetInstallTabProps {
  hasSaved: boolean;
  token: string | null;
  origin: string;
  regenerating: boolean;
  onGoCustomize: () => void;
  onRegenerateToken: () => void;
}

export function ChatWidgetInstallTab({
  hasSaved,
  token,
  origin,
  regenerating,
  onGoCustomize,
  onRegenerateToken,
}: ChatWidgetInstallTabProps): JSX.Element {
  const [platform, setPlatform] = useState<Platform>("code");
  const [format, setFormat] = useState<CodeFormat>("async");
  const [confirmRotate, setConfirmRotate] = useState(false);

  if (!hasSaved || !token) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 space-y-3">
        <p className="text-sm font-semibold text-amber-900">Save your widget before installing</p>
        <p className="text-xs text-amber-800">
          Configure your button style, welcome message, and WhatsApp number in the Customize tab and click{" "}
          <strong>Save and Set Live</strong> to generate your embed snippet.
        </p>
        <button
          type="button"
          onClick={onGoCustomize}
          className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700"
        >
          Go to Customize
        </button>
      </div>
    );
  }

  const snippet =
    format === "async"
      ? buildWidgetHtmlSnippet(origin, token)
      : format === "oneline"
        ? buildWidgetOneLineSnippet(origin, token)
        : buildWidgetNextSnippet(origin, token);

  const htmlSnippet = buildWidgetHtmlSnippet(origin, token);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {(
          [
            { id: "code", title: "With Code", badge: "</>" },
            { id: "shopify", title: "Shopify", badge: "S" },
            { id: "wordpress", title: "WordPress", badge: "W" },
          ] as const
        ).map((item) => {
          const active = platform === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPlatform(item.id)}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center transition-colors ${
                active
                  ? "border-brand-600 bg-brand-50/40 text-gray-900"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg font-mono text-sm font-bold ${
                  active ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                {item.badge}
              </span>
              <span className="text-xs font-medium">{item.title}</span>
            </button>
          );
        })}
      </div>

      {platform === "code" && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label htmlFor="cw-code-format" className="text-xs font-medium text-gray-700">
                Snippet Format
              </label>
              <select
                id="cw-code-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as CodeFormat)}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs text-gray-800"
              >
                <option value="async">HTML / JavaScript (Async Loader)</option>
                <option value="oneline">HTML (One-line Tag)</option>
                <option value="nextjs">Next.js (App Router)</option>
              </select>
            </div>
            <CopyButton value={snippet} label="widget embed snippet" />
          </div>

          <p className="text-xs text-gray-500">
            Paste this code before the closing <code>{"</body>"}</code> tag (or inside <code>{"<head>"}</code>) on your
            website.
          </p>

          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3.5 text-xs leading-relaxed text-slate-100">
            <code>{snippet}</code>
          </pre>
        </div>
      )}

      {platform === "shopify" && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">Install on Shopify</p>
            <CopyButton value={htmlSnippet} label="Shopify widget snippet" />
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-gray-600">
            <li>Open your Shopify Admin and go to <strong>Online Store → Themes</strong>.</li>
            <li>Click the <strong>…</strong> menu on your active theme and select <strong>Edit code</strong>.</li>
            <li>Open <code>layout/theme.liquid</code> and paste the snippet below right before <code>{"</body>"}</code>.</li>
            <li>Click <strong>Save</strong>. Changes you make in Customize will update live without re-pasting.</li>
          </ol>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3.5 text-xs leading-relaxed text-slate-100">
            <code>{htmlSnippet}</code>
          </pre>
        </div>
      )}

      {platform === "wordpress" && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">Install on WordPress</p>
            <CopyButton value={htmlSnippet} label="WordPress widget snippet" />
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-gray-600">
            <li>Open your WordPress Admin dashboard.</li>
            <li>Install or open a header/footer snippet plugin (e.g. WPCode) or go to <strong>Appearance → Theme File Editor → footer.php</strong>.</li>
            <li>Paste the snippet below into the <strong>Footer</strong> scripts box (before <code>{"</body>"}</code>).</li>
            <li>Save changes and clear any page cache so visitors see the button right away.</li>
          </ol>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3.5 text-xs leading-relaxed text-slate-100">
            <code>{htmlSnippet}</code>
          </pre>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-gray-800">Widget Token</p>
          <p className="font-mono text-xs text-gray-500">{token}</p>
        </div>
        {confirmRotate ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-amber-700">Old embed snippets will stop working.</span>
            <button
              type="button"
              disabled={regenerating}
              onClick={() => {
                setConfirmRotate(false);
                onRegenerateToken();
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              Confirm Rotate
            </button>
            <button
              type="button"
              onClick={() => setConfirmRotate(false)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmRotate(true)}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Regenerate Token
          </button>
        )}
      </div>
    </div>
  );
}
