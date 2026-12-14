-- Add header subtitle, customizable CTA button label, and powered-by visibility toggle to chat_widgets
ALTER TABLE "chat_widgets"
  ADD COLUMN "header_subtitle" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "cta_text" TEXT NOT NULL DEFAULT 'Start Chat',
  ADD COLUMN "hide_powered_by" BOOLEAN NOT NULL DEFAULT false;
