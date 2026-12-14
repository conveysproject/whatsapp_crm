"use client";

import type { JSX } from "react";
import { PermissionGate } from "@/components/PermissionGate";
import { ChatWidgetSettings } from "@/components/chat-widget/ChatWidgetSettings";

export default function ChatWidgetPage(): JSX.Element {
  return (
    <PermissionGate permission="settings_access">
      <ChatWidgetSettings />
    </PermissionGate>
  );
}
