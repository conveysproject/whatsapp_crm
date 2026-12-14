-- WhatsApp Website Chat Widget per organization
CREATE TABLE "chat_widgets" (
  "id"                     TEXT NOT NULL,
  "organization_id"        TEXT NOT NULL,
  "token"                  TEXT NOT NULL,
  "is_active"              BOOLEAN NOT NULL DEFAULT true,
  "form_factor"            TEXT NOT NULL DEFAULT 'full',
  "button_text"            TEXT NOT NULL DEFAULT 'Chat with us',
  "color_from"             TEXT NOT NULL DEFAULT '#12c665',
  "color_to"               TEXT NOT NULL DEFAULT '#009446',
  "image_preset"           TEXT NOT NULL DEFAULT 'support',
  "custom_image_url"       TEXT,
  "greeting"               TEXT NOT NULL DEFAULT 'Hi there!',
  "intro_message"          TEXT NOT NULL DEFAULT 'We are here to help you. Chat with us on WhatsApp for any queries.',
  "desktop_position"       TEXT NOT NULL DEFAULT 'right',
  "desktop_side_spacing"   INTEGER NOT NULL DEFAULT 20,
  "desktop_bottom_spacing" INTEGER NOT NULL DEFAULT 20,
  "mobile_position"        TEXT NOT NULL DEFAULT 'right',
  "mobile_side_spacing"    INTEGER NOT NULL DEFAULT 16,
  "mobile_bottom_spacing"  INTEGER NOT NULL DEFAULT 16,
  "phone_number"           TEXT NOT NULL DEFAULT '',
  "prefilled_message"      TEXT NOT NULL DEFAULT 'Hi! I would like to know more.',
  "created_at"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_widgets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "chat_widgets_organization_id_key" ON "chat_widgets"("organization_id");
CREATE UNIQUE INDEX "chat_widgets_token_key" ON "chat_widgets"("token");

ALTER TABLE "chat_widgets"
  ADD CONSTRAINT "chat_widgets_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
