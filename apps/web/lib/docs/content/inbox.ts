import type { DocCategory } from "../types";

export const inbox: DocCategory = {
  title: "Inbox",
  slug: "inbox",
  description:
    "Everything about the WBMSG shared team inbox — managing conversations, labels, canned responses, media, and AI smart replies.",
  icon: "💬",
  colorHex: "#0BBF77",
  bgHex: "#E6F9F1",
  articles: [
    {
      title: "WhatsApp Inbox Overview",
      slug: "inbox-overview",
      description:
        "Understand the layout of the WBMSG inbox and how real-time messaging works.",
      sections: [
        {
          heading: "Three-Panel Layout",
          steps: [
            "Conversation List (left) — all conversations sorted by most recent message",
            "Message Thread (center) — the full conversation history and compose form",
            "Contact Panel (right, toggleable) — contact details, fields, and deal links",
          ],
          image: {
            src: "/docs/screenshots/inbox/inbox-overview.png",
            alt: "WBMSG inbox three-panel layout",
            caption: "The WBMSG inbox: conversation list (left), message thread (center), contact panel (right)",
          },
        },
        {
          heading: "Real-Time Collaboration Without Collision",
          paragraphs: [
            "The inbox updates in real time via Socket.io — new messages appear instantly without a page refresh.",
            "When an automation is responding on behalf of your team, an amber banner with a spinner appears at the top of the message thread to indicate the bot is active.",
            "Because WBMSG supports unlimited agent seats on every workspace, sales and support staff can work side by side in the same WhatsApp number queue. Combine live conversation assignments, status queues (Open, Pending, Resolved), and Inbox Labels so multiple reps never duplicate replies to the same customer.",
          ],
        },
      ],
      faqs: [
        {
          question: "How many agents can use the WBMSG WhatsApp inbox at the same time?",
          answer: "Every WBMSG account includes unlimited team members at no per-seat charge. Your sales, support, and ops staff can collaborate in the same shared inbox concurrently.",
        },
        {
          question: "How do replies work after Meta's 24-hour messaging window closes?",
          answer: "When more than 24 hours have passed since the customer's last message, Meta requires an approved WhatsApp Message Template. Open the Template Picker directly inside the inbox composer to insert and send one.",
        },
        {
          question: "Can agents view CRM fields and Deals alongside a WhatsApp conversation?",
          answer: "Yes. Open the collapsible Contact Panel on the right side of any thread to inspect custom fields, lead statuses, tags, and linked Deals without leaving the conversation.",
        },
      ],
    },
    {
      title: "Using the Conversation List",
      slug: "conversation-list",
      description:
        "How the left-panel conversation list works and how to find conversations quickly.",
      sections: [
        {
          paragraphs: [
            "The left panel shows all conversations for your workspace. Each row displays the contact avatar, contact name, last message preview, timestamp, and an unread message badge.",
            "You can search conversations by contact name using the search bar at the top of the list.",
            "The list is real-time — new messages push conversations to the top as they arrive.",
          ],
        },
        {
          heading: "Navigating High-Volume Queues",
          paragraphs: [
            "During peak support windows or immediately after sending a broadcast campaign, unread badges and chronological reordering ensure active incoming customer replies never drop off-screen. Filter threads by conversation status or Inbox Labels above the list to prioritize urgent buyers or billing escalations ahead of general inquiries.",
            "Once an agent opens an unread thread and replies, the unread indicator clears cleanly across the queue so teammates can see which customers have already been assisted.",
          ],
        },
      ],
    },
    {
      title: "Managing Conversation Status",
      slug: "conversation-status",
      description:
        "How to use Open, Pending, and Resolved statuses to keep your inbox organised.",
      sections: [
        {
          paragraphs: [
            "Every conversation has a status that reflects where it is in your workflow. Change the status from the Conversation Header dropdown.",
          ],
          steps: [
            "Open (green) — active conversation that needs agent attention",
            "Pending (amber) — waiting on a customer reply",
            "Resolved (gray) — closed or completed conversation",
          ],
        },
        {
          heading: "SLA Discipline & Automation Triggers",
          paragraphs: [
            "Marking completed issues as Resolved keeps your Open queue crisp and directly powers Analytics Resolution Rate reporting across your support team. Use Pending whenever you have requested additional documents, order numbers, or confirmation from the customer and do not want unresolved threads cluttering active work.",
            "You can also attach Visual Flow Builder workflows to the 'Conversation Resolved' trigger to send an automated CSAT feedback request or log post-support updates automatically. If a resolved customer replies again later, the thread surfaces promptly in Open so agents catch the follow-up right away.",
          ],
        },
      ],
    },
    {
      title: "Assigning Conversations",
      slug: "assigning-conversations",
      description: "How to assign a conversation to a specific agent.",
      sections: [
        {
          paragraphs: [
            "Open a conversation and click the person icon (Assign) in the top-right of the conversation header.",
            "A searchable dropdown appears listing available agents. If your admin has enabled 'Show only same-team members in assignee list' in Team Controls, only your teammates are shown.",
            "Click an agent to assign the conversation to them. The button updates to show the assignee's first name in green.",
            "To unassign, open the dropdown and click Unassign.",
          ],
        },
        {
          heading: "Manual Handoff vs Automated Routing",
          paragraphs: [
            "In addition to manual handoffs from the conversation header, workspaces can automate assignments in two ways: configure condition-based Assignment Rules under Settings > Contact Settings, or use the Assign Agent action node inside Visual Flow Builder once automated pre-qualification finishes.",
            "Every assigned conversation also surfaces directly in that agent's personal My Work queue so nothing falls through shift changes.",
          ],
          tip: "Assigned agents receive an in-app notification when a conversation is assigned to them.",
        },
      ],
    },
    {
      title: "Conversation Labels",
      slug: "labels",
      description:
        "How to apply, filter, and manage labels to organise conversations.",
      sections: [
        {
          paragraphs: [
            "Labels let you categorise conversations — for example 'Urgent', 'Sales', or 'Support'. They appear as badges in the conversation list and can be used to filter the inbox.",
          ],
        },
        {
          heading: "Applying a Label",
          steps: [
            "Open a conversation and click the label dropdown in the Conversation Header",
            "Search existing labels or type a new name",
            "If the typed name does not match any existing label, an option to create it appears inline",
            "Select or create the label to apply it",
            "Use the clear button to remove the label",
          ],
        },
        {
          heading: "Filtering and Managing Labels",
          steps: [
            "Filter the conversation list by label using the label filter above the list",
            "Manage all labels (create, rename, delete) in Settings > Labels",
          ],
        },
        {
          heading: "Inbox Labels vs Contact Labels",
          paragraphs: [
            "Remember that Inbox Labels categorize specific conversation threads inside your live queue, whereas Contact Labels tag the underlying customer record persistently for Broadcast Campaign targeting and CRM segment filters.",
          ],
        },
      ],
    },
    {
      title: "Sending Messages",
      slug: "sending-messages",
      description:
        "All the ways you can compose and send messages from the inbox.",
      sections: [
        {
          paragraphs: [
            "Type your message in the text input field at the bottom of the message thread, then click Send or press Enter.",
          ],
        },
        {
          heading: "Attachments & Rich Content",
          steps: [
            "Attach media — open the attachment menu to send an image, video, document, or audio file",
            "WhatsApp templates — use the Template Picker to search and insert an approved template",
            "Interactive messages — use the Interactive Message Picker to send button messages, quick replies, or list messages",
            "Media Library — use the Media Asset Picker to select a previously uploaded file",
            "Canned responses — type / (slash) in the compose box to open the canned response shortcut menu, search, and insert",
          ],
        },
        {
          heading: "Respecting the 24-Hour Customer Service Window",
          paragraphs: [
            "Inside 24 hours of the customer's most recent inbound message, agents can send free-form text, media, canned replies, and interactive button messages freely — and support replies are never counted toward WBMSG monthly message usage. Outside 24 hours, select an approved Meta template from the Template Picker to re-open the chat cleanly.",
          ],
        },
      ],
    },
    {
      title: "Using Canned Responses",
      slug: "canned-responses",
      description:
        "How to create and insert pre-written reply shortcuts to speed up common responses.",
      sections: [
        {
          paragraphs: [
            "Canned responses are pre-written message shortcuts agents can insert instantly. Each has a shortcut key (e.g. !hello), response text, and an optional media attachment. The response text supports {{first_name}} and {{last_name}} variables.",
          ],
        },
        {
          heading: "Inserting a Canned Response",
          steps: [
            "Click in the message compose box",
            "Type / (forward slash) to open the canned response menu",
            "Search by shortcut name and select the response to insert it",
            "Review and edit before sending",
          ],
        },
        {
          heading: "Managing Canned Responses",
          paragraphs: [
            "Create and manage canned responses in Settings > Canned Responses.",
            "Canned shortcuts excel for recurring troubleshooting steps, pricing explanations, GST invoice instructions, payment links, and store timings — shaving minutes off First Response Time while ensuring every agent shares consistent policy wording.",
            "Attach product catalogs or troubleshooting diagrams alongside shortcuts where helpful, and train new teammates during onboarding on your core / slash commands so live chat consistency stays high from day one.",
          ],
        },
      ],
    },
    {
      title: "AI Smart Replies",
      slug: "smart-replies",
      description:
        "How WBMSG suggests AI-generated replies based on conversation context.",
      sections: [
        {
          paragraphs: [
            "When an AI bot is enabled for your workspace, a Smart Replies panel appears in the inbox. The AI reads the conversation and suggests a reply for the agent to review.",
            "Click a suggestion to insert it into the compose box, then edit or send it.",
          ],
          warning:
            "Always review AI suggestions before sending — AI can make mistakes. Never send a smart reply without confirming it is accurate.",
        },
        {
          heading: "Keeping Your AI Suggestions Accurate",
          paragraphs: [
            "Admins control tone, policy boundaries, and creativity under Settings > AI using the System Prompt and Temperature slider. Writing concise product rules and refund policies in your System Prompt ensures drafted replies match your exact business commitments.",
            "When a contact already has a saved conversation summary, WBMSG reads the latest 6 messages for low-latency suggestions, keeping human agents firmly in control before anything reaches WhatsApp.",
          ],
        },
      ],
    },
    {
      title: "Contact Panel",
      slug: "contact-panel",
      description:
        "How to use the right-side contact panel to view and act on contact details without leaving the inbox.",
      sections: [
        {
          paragraphs: [
            "Toggle the Contact Panel open or closed using the button in the Conversation Header.",
          ],
        },
        {
          heading: "What the Panel Shows",
          steps: [
            "Full name, phone number, and email",
            "Tags and lead status",
            "Assigned agent",
            "Groups the contact belongs to",
            "Custom field values",
            "Conversation status and last message time",
          ],
        },
        {
          heading: "Actions",
          steps: [
            "Click 'Create Deal' to start a deal linked to this contact",
            "Click the link to the full contact profile to edit all contact details",
          ],
        },
        {
          heading: "Why Agents Keep the Contact Panel Open",
          paragraphs: [
            "Having full CRM fields, group memberships, lead status, and deal creation tools pinned beside the active thread saves agents from switching tabs mid-chat — making it effortless to turn live product inquiries into qualified Kanban deals.",
            "Agents can also review assigned ownership, verify custom order fields before promising delivery dates, and jump straight into the full contact timeline when deeper historical context is needed for complex renewals or support escalations.",
          ],
        },
      ],
    },
    {
      title: "Media & Voice Messages",
      slug: "media-and-voice",
      description:
        "How to send and receive images, videos, documents, audio, and voice notes in the inbox.",
      sections: [
        {
          heading: "Receiving Media",
          paragraphs: [
            "You can receive any media type customers send via WhatsApp: images, videos, documents, audio files, voice notes, and stickers. All media types display inline in the message thread.",
            "Voice notes received from customers include a built-in audio player — click play to listen.",
          ],
        },
        {
          heading: "Sending Media",
          paragraphs: [
            "Use the attachment menu in the compose form to send images, video, documents, or audio files to customers.",
            "Store frequently shared PDFs, brochures, onboarding decks, and product images in Settings > Media Library so agents can pick pre-uploaded files immediately instead of uploading copies every time.",
          ],
          note: "Sending voice notes via the WhatsApp Business API is not supported by Meta. Only regular audio file attachments can be sent, and they will not appear as native voice notes on the customer's device.",
        },
      ],
    },
  ],
};
