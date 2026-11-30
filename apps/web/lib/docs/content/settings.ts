import type { DocCategory } from "../types";

export const settings: DocCategory = {
  title: "Settings",
  slug: "settings",
  description: "Configure your workspace, team, integrations, and billing.",
  icon: "⚙️",
  colorHex: "#374D3E",
  bgHex: "#E0EBE5",
  articles: [
    {
      title: "Members & Teams",
      slug: "members-and-teams",
      description: "Invite team members, manage roles, and organize agents into teams.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/members.png",
            alt: "Team members and invite management",
            caption: "Settings > Members — view team roles, assignments, and invite new agents",
          },
        },
        {
          paragraphs: [
            "Go to Settings > Members to manage everyone in your workspace.",
            "The member list shows each agent's Name, Phone, Email, Role, Team, Joined date, and Last Sign-in.",
            "Use the search bar to find a member by name or email.",
          ],
        },
        {
          heading: "Inviting Members",
          paragraphs: [
            "Click Invite Agent, enter the person's email, select their role (Admin, Manager, Agent, or Viewer), and optionally assign them to a team and team role (Lead or Member). An invitation email is sent automatically.",
            "The invite button is disabled when your seat limit is reached. Click Add Seats to upgrade.",
          ],
        },
        {
          heading: "Editing a Member",
          paragraphs: [
            "Click the pencil icon on any member row to open the Edit Agent modal.",
            "You can change their Role and Team assignment (including team role) from here.",
            "Admins cannot edit their own role.",
          ],
        },
        {
          heading: "Removing a Member",
          paragraphs: [
            "Click the trash icon on the member row and confirm. The agent is deactivated immediately and can no longer log in. Their data and conversation history are retained.",
          ],
        },
        {
          heading: "Managing Teams",
          paragraphs: [
            "Go to Settings > Manage Teams (also accessible from the settings gear popup) to create and edit teams.",
            "Each team has a name, a list of members, and one or more Leads. At least one Lead is required per team.",
            "Toggle 'Members can view all contacts' per team to allow that team's agents to see contacts assigned to other teams.",
          ],
        },
        {
          heading: "Team Controls",
          paragraphs: [
            "The Team Controls toggle on the Manage Teams page — 'Show only same-team members in assignee list' — restricts the conversation assignee dropdown in the inbox to show only agents in the same team as the current user.",
            "When disabled, all org members are shown in the assignee dropdown.",
          ],
        },
      ],
    },
    {
      title: "Roles & Permissions",
      slug: "roles-permissions",
      description: "View and edit what each role can access and do in WBMSG.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/roles.png",
            alt: "Role-based access permissions checklist",
            caption: "Settings > Roles — customize granular permissions per workspace role",
          },
        },
        {
          paragraphs: [
            "Go to Settings > Roles to manage role-based access control.",
            "The default roles are: Super Admin, Admin, Manager, Agent, and Viewer.",
            "Click any role to view its permission checklist and make changes.",
          ],
        },
        {
          heading: "Permission Sections",
          paragraphs: [
            "Permissions are grouped into sections: Inbox, Contacts, Templates, Campaigns, Automation, Deals, Analytics, Settings, and Billing.",
            "Each section has sub-permissions — for example, the Contacts section includes contacts_add, contacts_delete, and contacts_export.",
            "The 'Apply to all new members with this role' toggle makes the current permission set the default for anyone invited with that role.",
          ],
        },
        {
          heading: "Applying Least-Privilege Access Safely",
          paragraphs: [
            "To prevent accidental list exports or unintended bulk deletes by junior staff, review the `contacts_export` and `contacts_delete` toggles inside your Agent role before onboarding larger support shifts. Managers generally hold Campaign and Deal editing privileges, while Viewers serve audits, leadership, or external QA observers without modifying live customer threads.",
          ],
          note: "Super Admin and Admin have all permissions and cannot be restricted.",
        },
      ],
    },
    {
      title: "WhatsApp Account Settings",
      slug: "whatsapp-account",
      description: "View your connected WhatsApp Business Account and manage the connection.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/whatsapp-account.png",
            alt: "Connected WhatsApp Business Account status",
            caption: "Settings > WhatsApp Account — inspect number status, quality rating, and sync",
          },
        },
        {
          paragraphs: [
            "Go to Settings > WhatsApp Account to see your connected WABA information.",
            "The page shows your phone number, display name, quality rating, and current connection status.",
            "Use the Sync button to pull the latest phone number data from Meta.",
            "Use the Disconnect button to remove the WhatsApp connection from your workspace.",
          ],
        },
        {
          heading: "When to Sync or Audit Connection Status",
          paragraphs: [
            "Whenever you update your display name, business verification status, or phone tier inside Meta Business Manager, run Sync here so WBMSG pulls the refreshed metadata without waiting for scheduled polling.",
            "Monitoring your Meta Quality Rating alongside Settings > WhatsApp Account helps teams catch green-to-yellow dips early before outbound messaging limits tighten, giving you time to adjust campaign pacing and opt-out filtering immediately.",
          ],
          warning: "Disconnecting your WhatsApp account will stop all message sending and receiving immediately.",
        },
      ],
    },
    {
      title: "Contact Settings",
      slug: "contact-settings",
      description: "Custom fields, lead statuses, and auto-assignment rules for contacts.",
      sections: [
        {
          paragraphs: [
            "Go to Settings > Contact Settings. The page has three tabs.",
          ],
        },
        {
          heading: "Contact Fields Tab",
          paragraphs: [
            "Create, edit, and delete custom fields that appear on every contact record. See the Custom Fields article for full details.",
          ],
        },
        {
          heading: "Lead Statuses Tab",
          paragraphs: [
            "Create custom lead statuses with a name and a color. These statuses appear on contact records and can be used in filters.",
          ],
        },
        {
          heading: "Assignment Rules Tab",
          paragraphs: [
            "Assignment rules automatically assign incoming conversations to a specific agent or team based on conditions you define.",
            "Each rule has a Name, one or more Conditions (IF [field] [operator] [value]), and an Assign To action (User or Team).",
            "You can Create, Edit, Delete, Reorder, Enable, or Disable rules. Rules are evaluated in priority order — the order you set matters.",
          ],
        },
        {
          heading: "Priority Ordering Tips",
          paragraphs: [
            "Place specific high-priority rules (such as VIP tag routing or city-specific account managers) at the top of your priority list and catch-all fallback team assignments at the bottom so broad defaults never intercept specialist accounts first.",
          ],
        },
      ],
    },
    {
      title: "Labels",
      slug: "labels-settings",
      description: "Create and manage Contact Labels and Inbox Labels.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/labels.png",
            alt: "Contact labels and inbox labels settings",
            caption: "Settings > Labels — organize contacts and live inbox queues with color-coded tags",
          },
        },
        {
          paragraphs: [
            "WBMSG has two separate label systems.",
            "Contact Labels (Settings > Labels) tag contacts for organization and filtering. The usage count for each label is shown.",
            "Inbox Labels (Settings > Inbox Labels) label conversations in the inbox to help manage queues and routing.",
            "Both label types support create, edit, and delete actions. Each label has a name and a color.",
          ],
        },
        {
          heading: "Keeping Label Taxonomies Clean",
          paragraphs: [
            "Define distinct color conventions across Contact Labels (e.g. 'Wholesale Buyer', 'Annual Subscriber', 'Mumbai Region') and Inbox Labels (e.g. 'Urgent', 'Refund Requested', 'Escalated') so agents immediately tell customer attributes apart from live ticket severity.",
            "Review usage counts periodically to merge duplicate tags before segment lists fragment.",
          ],
          tip: "Use Inbox Labels to route and prioritize conversation queues — for example, labels like 'Urgent' or 'VIP' help agents know which conversations to handle first.",
        },
      ],
    },
    {
      title: "Canned Responses",
      slug: "canned-responses-settings",
      description: "Create shortcut responses your team can insert with a single keystroke.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/canned-responses.png",
            alt: "Canned responses shortcut library",
            caption: "Settings > Canned Responses — manage slash reply shortcuts and media attachments",
          },
        },
        {
          paragraphs: [
            "Go to Settings > Canned Responses to manage your saved reply shortcuts.",
            "The list shows each response's Shortcut, Response Text, and Last Used date.",
          ],
        },
        {
          heading: "Creating a Canned Response",
          paragraphs: [
            "Click Create and enter a shortcut key (for example, !hello), the response text, and optionally attach media.",
            "Response text supports template variables: {{first_name}} and {{last_name}} are substituted automatically when the response is inserted.",
          ],
        },
        {
          heading: "Using Canned Responses in the Inbox",
          paragraphs: [
            "In the inbox compose box, type / to open the canned response picker. Start typing the shortcut to filter the list, then select a response to insert it.",
            "Check Last Used dates quarterly to update outdated pricing sheets or holiday hours and retire stale shortcuts that agents rarely select.",
          ],
          tip: "Keep shortcuts short and memorable — agents rely on them under time pressure.",
        },
      ],
    },
    {
      title: "Media Library",
      slug: "media-library",
      description: "Store and reuse images, videos, documents, and audio across your workspace.",
      sections: [
        {
          paragraphs: [
            "Go to Settings > Media Library to manage your shared media assets.",
            "Assets are displayed in a grid view. Supported file types include images, videos, documents, and audio.",
          ],
        },
        {
          heading: "Actions",
          paragraphs: [
            "Upload New — add a new asset to the library.",
            "Delete — remove an asset permanently.",
            "Copy Link — copy the asset's URL to your clipboard.",
            "Use in Template — open the asset directly in the template editor.",
            "Uploaded assets appear in the Media Asset Picker whenever you are composing a message or building a template.",
          ],
        },
        {
          heading: "Centralized Brand Assets for Fast Teams",
          paragraphs: [
            "Storing approved PDF catalogs, onboarding guides, GST invoices, and product images once in Media Library prevents agents from sending mismatched screenshots from local desktops and accelerates template creation across campaigns.",
            "Remove obsolete seasonal flyers cleanly, though verify first whether active Auto-Replies or Canned Responses reference an asset URL before deleting it permanently.",
          ],
        },
      ],
    },
    {
      title: "Notification Settings",
      slug: "notifications",
      description: "Control which events trigger alerts and how you receive them.",
      sections: [
        {
          paragraphs: [
            "Go to Settings > Notifications to configure your alert preferences.",
            "Toggle sound notifications on or off.",
            "Choose which events trigger alerts: new inbox message, assigned conversation, campaign completed, flow triggered, and others.",
            "Set your desktop notification preferences to control whether browser notifications are shown.",
          ],
        },
        {
          heading: "Balancing Focus With SLA Speed",
          paragraphs: [
            "Support agents handling live WhatsApp queues typically keep Sound and Browser Desktop Notifications active for 'Assigned Conversation' and 'New Inbox Message' so incoming buyers receive instant first replies even when switching browser tabs.",
            "Managers overseeing scheduled campaigns can subscribe selectively to 'Campaign Completed' and mute routine flow triggers to avoid unnecessary distraction while still getting alerted the moment large dispatches finish.",
            "Make sure your operating system and browser allow notifications for wbmsg.com so background desktop alerts appear promptly during active support hours.",
          ],
        },
      ],
    },
    {
      title: "Webhook Actions",
      slug: "webhook-actions",
      description: "Send HTTP POST payloads to external URLs when events occur in WBMSG.",
      sections: [
        {
          paragraphs: [
            "Go to Settings > Webhook Actions to manage outbound webhooks.",
            "When a trigger event fires, WBMSG sends an HTTP POST to the URL you configure.",
          ],
        },
        {
          heading: "Creating a Webhook",
          paragraphs: [
            "Click Create Webhook, choose the trigger event, enter the destination URL, optionally add a secret token for request signing, and enable the webhook.",
            "Available trigger events include: conversation created, message received, conversation resolved, deal won, and contact created.",
            "Use the Test button to send a sample payload to your URL and verify it is working.",
          ],
        },
        {
          heading: "Managing Webhooks",
          paragraphs: [
            "Edit or delete existing webhooks from the list. Each webhook can be individually enabled or disabled without deleting it.",
            "Always configure a secret signing token in production so your receiving backend verifies authenticity before writing CRM events such as Deal Won into accounting, ERP, or shipping software.",
          ],
        },
      ],
    },
    {
      title: "Vendor & API Settings",
      slug: "vendor-settings",
      description: "Configure bot timing, automatic message deletion, API credentials, and usage logs.",
      sections: [
        {
          paragraphs: [
            "Go to Settings > Advanced Settings to configure workspace timing controls and manage API credentials.",
            "Bot Response Timeout — set how many seconds WBMSG waits before considering the bot unresponsive.",
            "API Credentials — create, edit, rotate, and revoke up to 10 active Auth ID and Auth Token pairs used by the WBMSG REST API. The Auth Token is shown only once when created or rotated, alongside optional HTTPS Callback URL (outbound delivery statuses) and Inbound URL (incoming customer messages).",
            "View Usage — track 24h, 7d, and 30d API request counts, endpoint breakdown, failed requests, and webhook callback attempts.",
          ],
          note: "API Credentials require API access to be enabled on your account. Contact support if you need API access turned on for your workspace.",
        },
        {
          heading: "Security & Credential Hygiene",
          paragraphs: [
            "Store newly generated Auth Tokens inside server-side secret managers or environment variables right after rotation, never inside frontend client bundles. Whenever an integration engineer leaves or suspects exposure, rotate the credential or revoke the older key immediately.",
            "For complete REST endpoint guides, HTTP Basic authentication setup, WhatsApp template management, and HMAC-SHA256 webhook verification samples, visit the Developer API section in this Help Center.",
          ],
        },
      ],
    },
    {
      title: "Billing & Subscription",
      slug: "billing",
      description: "View your current plan, usage, invoices, and manage your subscription.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/billing.png",
            alt: "Workspace billing usage and invoices",
            caption: "Settings > Billing — track monthly usage bands, invoices, and payment currency",
          },
        },
        {
          paragraphs: [
            "Go to Settings > Billing to manage your subscription.",
            "The page shows your current plan tier and usage metrics with progress bars for each limit — Contacts, Campaigns, and others.",
          ],
        },
        {
          heading: "Subscription Management",
          paragraphs: [
            "WBMSG uses Stripe for subscription billing.",
            "The billing page shows your subscription status and current period end date.",
            "Click Manage Subscription to open the Stripe portal where you can update payment methods, download invoices, and cancel.",
            "Invoice history is listed on the billing page.",
          ],
        },
        {
          heading: "Plans & Transactions",
          paragraphs: [
            "An available plans table shows what each tier includes, with upgrade buttons next to plans above your current tier.",
            "The transaction history table shows each transaction's Date, Amount, Currency, Status, and Payment Gateway.",
            "Note that Meta bills official conversation fees (Marketing, Utility, Authentication) directly to your connected Meta Business Manager payment method with zero WBMSG markup.",
          ],
          note: "Pricing is shown in INR or USD depending on your account's currency setting.",
        },
      ],
    },
    {
      title: "Branding Settings",
      slug: "branding",
      description: "Configure white-label brand name, primary color, logos, support email, and your /c/ client sign-in URL.",
      sections: [
        {
          paragraphs: [
            "Agency/parent admins can open Settings > Branding to white-label WBMSG for themselves and their linked client workspaces.",
            "Set your Brand name (2–40 characters), choose a Primary color (#RRGGBB) to generate the theme palette across buttons and menus, add a required Support email, and pick a Web address slug to launch your branded client sign-in page at /c/<your-address>.",
            "Upload light and dark variants for Logo, Small logo, and Favicon (PNG, JPEG, WebP, or ICO for favicons), preview updates live, and optionally toggle Hide 'Powered by WBMSG'.",
          ],
          note: "Once your brand is approved and shows Live, click View as client to test the /c/<your-address> portal. Changing Brand name, Web address, or images requires re-approval before going back live.",
        },
        {
          heading: "Full White-Label & Email Setup",
          paragraphs: [
            "Paired with Settings > Email (custom SMTP or SendGrid, Mailgun, Postmark, Resend, Brevo, SparkPost) and the Clients workspace portal, linked client organizations inherit your approved brand and email experience automatically.",
            "Read the White Label & Agencies section in this Help Center for complete asset size limits, custom email setup, and client workspace management steps.",
          ],
          tip: "Use transparent PNG or WebP images for logos and test both standard and dark-mode image slots so branding looks crisp everywhere.",
        },
      ],
    },
    {
      title: "AI Settings",
      slug: "ai-settings",
      description: "Configure the AI chatbot's behavior, personality, and context window.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/settings/ai.png",
            alt: "Workspace AI assistant prompt and temperature settings",
            caption: "Settings > AI — configure your System Prompt, Temperature, and bot toggle",
          },
        },
        {
          paragraphs: [
            "Go to Settings > AI to configure the AI assistant.",
            "System Prompt — a multi-line text area where you write instructions for the AI chatbot's personality and behavior.",
            "Temperature — a slider from 0 to 1 that controls how creative or consistent the AI's responses are. Lower values produce more predictable replies.",
            "Enable/Disable AI Chatbot toggle — turns the AI bot on or off for your workspace.",
          ],
        },
        {
          heading: "Context Window",
          paragraphs: [
            "When a contact has an existing AI summary saved, the AI reads the last 6 messages to keep token usage low.",
            "For contacts with no prior summary, the AI reads the last 30 messages to build context.",
          ],
        },
        {
          heading: "Prompt & Temperature Guidelines",
          paragraphs: [
            "Include clear company tone, refund disclaimers, support hours, and strict instructions never to invent unconfirmed prices inside your System Prompt, and keep Temperature around 0.2–0.4 for consistent factual Smart Replies.",
          ],
          note: "The AI uses a contact's past conversation summary when available to reduce token usage and response latency.",
        },
      ],
    },
    {
      title: "Account Details",
      slug: "account-details",
      description: "Read-only information about your organization's account.",
      sections: [
        {
          paragraphs: [
            "Go to Settings > Account Details to view your organization's account information.",
            "All fields on this page are read-only.",
            "Fields shown: Organization Name, Plan Tier, Created Date, WABA ID, WhatsApp Business Account ID, Organization Status, and Trial End Date (if your account is currently on a trial).",
          ],
        },
        {
          heading: "Using Account IDs During Support Escalations",
          paragraphs: [
            "Because Account Details displays your verified WABA ID and Organization Status in one read-only view, copy those exact identifiers whenever opening Meta Business support tickets or contacting WBMSG support regarding webhook sync, display-name approvals, or template category reviews.",
            "Administrators should also confirm Trial End Date or workspace status alongside Connected WhatsApp account details before scheduling multi-day automated drips or migrating high-volume broadcast lists into production campaigns. If your workspace is linked to an agency/parent organization, Account Details also displays the Linked organizations card showing admin access logs and a Leave option.",
          ],
        },
      ],
    },
  ],
};
