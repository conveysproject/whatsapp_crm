"use client";

import { useEffect } from "react";

const WIDGET_TOKEN = "cw_86cd0c7adfd5e5d8ad02e4b2";
const WIDGET_SRC = "/widget/v1/widget.js";

type WaWidgetFn = ((...args: unknown[]) => void) & { q?: unknown[][]; l?: number };
type WidgetWindow = Window & {
  WaWidgetObject?: string;
  waWidget?: WaWidgetFn;
  __waWidgetLoaded?: boolean;
};

/** WhatsApp chat widget — rendered on the public home page only. */
export default function PublicChatWidget(): null {
  useEffect(() => {
    const w = window as WidgetWindow;
    if (!w.waWidget) {
      const q: WaWidgetFn = (...args: unknown[]) => {
        (q.q = q.q ?? []).push(args);
      };
      q.l = Date.now();
      w.WaWidgetObject = "waWidget";
      w.waWidget = q;
    }

    if (!w.__waWidgetLoaded) {
      w.__waWidgetLoaded = true;
      w.waWidget("init", WIDGET_TOKEN);
      const s = document.createElement("script");
      s.async = true;
      s.src = WIDGET_SRC;
      document.head.appendChild(s);
    } else {
      w.waWidget("show");
    }

    // Navigating from home into the app must not leave the widget on screen.
    return () => {
      w.waWidget?.("hide");
    };
  }, []);

  return null;
}
