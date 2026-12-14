import type { JSX } from "react";
import type { WidgetImagePreset } from "@WBMSG/shared";

export function WhatsAppGlyph({ className = "w-5 h-5" }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.12c-.24.69-1.42 1.32-1.97 1.4-.52.08-1.18.11-1.91-.12-.45-.14-1.02-.34-1.75-.66-3.08-1.33-5.09-4.43-5.24-4.63-.15-.2-1.25-1.66-1.25-3.17 0-1.51.79-2.25 1.07-2.56.28-.3.61-.38.81-.38.2 0 .41.01.59.01.19 0 .45-.07.7.54.26.62.88 2.14.95 2.3.08.15.13.34.03.54-.1.2-.15.33-.3.5-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.36.08.13.08.76-.16 1.45z" />
    </svg>
  );
}

export function WidgetIllustration({
  preset,
  className = "w-24 h-14",
}: {
  preset: Exclude<WidgetImagePreset, "none" | "custom">;
  className?: string;
}): JSX.Element {
  switch (preset) {
    case "support":
      return (
        <svg className={className} viewBox="0 0 120 72" fill="none" aria-hidden="true">
          <circle cx="60" cy="36" r="30" fill="#ECFDF5" />
          <path d="M40 38c0-11 9-20 20-20s20 9 20 20" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
          <rect x="34" y="34" width="10" height="16" rx="5" fill="#059669" />
          <rect x="76" y="34" width="10" height="16" rx="5" fill="#059669" />
          <circle cx="60" cy="40" r="12" fill="#A7F3D0" />
          <path d="M48 56c3 4 7 6 12 6h8" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "team":
      return (
        <svg className={className} viewBox="0 0 120 72" fill="none" aria-hidden="true">
          <circle cx="42" cy="30" r="10" fill="#D1FAE5" />
          <circle cx="78" cy="30" r="10" fill="#D1FAE5" />
          <circle cx="60" cy="26" r="12" fill="#6EE7B7" />
          <path d="M26 58c0-8 7-14 16-14s16 6 16 14" fill="#A7F3D0" />
          <path d="M62 58c0-8 7-14 16-14s16 6 16 14" fill="#A7F3D0" />
          <path d="M42 60c0-10 8-17 18-17s18 7 18 17" fill="#10B981" />
        </svg>
      );
    case "finance":
      return (
        <svg className={className} viewBox="0 0 120 72" fill="none" aria-hidden="true">
          <rect x="28" y="16" width="64" height="42" rx="10" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="2" />
          <path d="M40 46l12-12 10 8 16-16" stroke="#059669" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="78" cy="26" r="4" fill="#10B981" />
        </svg>
      );
    case "store":
      return (
        <svg className={className} viewBox="0 0 120 72" fill="none" aria-hidden="true">
          <path d="M32 28h56l-5 28H37l-5-28z" fill="#A7F3D0" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M46 28v-4a14 14 0 0128 0v4" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
          <circle cx="51" cy="40" r="2.5" fill="#047857" />
          <circle cx="69" cy="40" r="2.5" fill="#047857" />
        </svg>
      );
  }
}
