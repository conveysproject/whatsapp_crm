import type { DocCategory } from "../types";

export const whiteLabel: DocCategory = {
  title: "White Label & Agencies",
  slug: "white-label",
  description:
    "Customize WBMSG with your agency brand, client sign-in portal, custom email provider, and multi-client management.",
  icon: "🏷️",
  colorHex: "#7C3AED",
  bgHex: "#EDE9FE",
  articles: [
    {
      title: "White-Label Branding & Client Portal",
      slug: "white-label-branding",
      description:
        "Configure your own brand name, colors, light/dark logos, support email, and branded /c/ sign-in URL for your clients.",
      sections: [
        {
          paragraphs: [
            "Agency and partner organizations with client management enabled can white-label the workspace under their own brand identity. Once approved, your own users and every linked client workspace automatically see your brand name, logos, favicon, color palette, email branding, and dedicated sign-in portal.",
            "Individual client workspaces do not manage separate white-label settings — they inherit your approved organization brand automatically as soon as they accept your client invitation.",
          ],
          note: "White-label branding and email settings appear under Settings → Branding and Settings → Email for agency/parent administrators.",
        },
        {
          heading: "Brand Identity & Web Address Settings",
          paragraphs: [
            "Open Settings → Branding to configure your brand details. Choosing a single Primary Color automatically generates your full theme palette across the sidebar, buttons, invitations, and client sign-in screens without any default flash.",
          ],
          fields: [
            {
              name: "Brand name",
              type: "2–40 chars",
              required: true,
              description: "Displayed in the app navigation, page titles, invitation screens, and branded emails.",
            },
            {
              name: "Primary color",
              type: "Hex (#RRGGBB)",
              required: true,
              description: "Generates your entire UI accent scale for buttons, active states, and links.",
            },
            {
              name: "Support email",
              type: "Email address",
              required: true,
              description: "Shown to your clients so they can contact you directly. Required before brand approval.",
            },
            {
              name: "Web address",
              type: "3–40 chars",
              required: true,
              description:
                "Lowercase letters, numbers, and single hyphens. Creates your branded client sign-in portal at /c/<your-address>.",
            },
            {
              name: "Hide 'Powered by WBMSG'",
              type: "Toggle",
              required: false,
              description: "Removes platform attribution badges from branded surfaces once white-label is live.",
            },
          ],
        },
        {
          heading: "Logos, Favicons & Dark Mode Assets",
          paragraphs: [
            "Upload crisp brand assets in the Images section using PNG, JPEG, or WebP files (favicons also accept ICO). Expand Dark mode images to provide separate light-on-dark variants when logos appear against dark headers or backgrounds.",
          ],
          fields: [
            {
              name: "Logo / Logo (dark mode)",
              type: "PNG, JPEG, WebP",
              description: "Full logo shown in the workspace sidebar and branded sign-in portal (max 1 MB).",
            },
            {
              name: "Small logo / Small logo (dark mode)",
              type: "PNG, JPEG, WebP",
              description: "Compact mark used in narrow spaces such as collapsed menus (max 1 MB).",
            },
            {
              name: "Favicon / Favicon (dark mode)",
              type: "PNG, JPEG, WebP, ICO",
              description: "Browser tab icon shown across your white-labeled portal and dashboard (max 256 KB).",
            },
          ],
        },
        {
          heading: "Live Preview, Client Portal & Approval Workflow",
          paragraphs: [
            "As you edit details, the Preview card updates live on Settings → Branding. Every submitted brand goes through review before going live so clients continue seeing the standard interface until approval completes.",
            "Once your brand shows the Live status banner and has a saved web address, click View as client to open your branded /c/<your-address> sign-in page in a new tab.",
          ],
          warning:
            "Updating your Brand name, Web address, or adding/replacing/removing any brand image after going Live switches white-label off until the updated assets are approved again. Changing Primary color or Support email keeps your approved status active.",
        },
      ],
    },
    {
      title: "Custom Email Provider (SMTP & Email APIs)",
      slug: "custom-email-provider",
      description:
        "Send client invitations, notices, and white-labeled billing emails from your own address via SMTP or an email API.",
      sections: [
        {
          paragraphs: [
            "Open Settings → Email to connect your own email sending service. Instead of sending from the default platform mailbox, emails carry your chosen From address, From name, and Reply-to address.",
            "Your credentials (SMTP passwords or HTTP API keys) are write-only and are never displayed again after saving.",
          ],
        },
        {
          heading: "Supported SMTP Presets & Email Services",
          paragraphs: [
            "Choose a pre-configured SMTP preset, custom SMTP host, or a direct HTTP email API provider from the Email provider dropdown.",
          ],
          fields: [
            {
              name: "SMTP presets",
              type: "SMTP",
              description:
                "Gmail / Google Workspace, Microsoft 365, Amazon SES (SMTP + AWS region), GoDaddy, Zoho Mail, and Other SMTP supporting ports 25, 465, 587, or 2525 with SSL/TLS or STARTTLS.",
            },
            {
              name: "Email services",
              type: "HTTP API",
              description:
                "SendGrid (with region), Mailgun (sending domain + US/EU region), Postmark, Resend, Brevo, and SparkPost (US/EU region).",
            },
            {
              name: "From address",
              type: "Email",
              required: true,
              description: "Verified sender address used for outgoing emails.",
            },
            {
              name: "From name & Reply-to",
              type: "Optional",
              required: false,
              description: "Display sender name and reply-to mailbox where recipient replies are delivered.",
            },
          ],
          warning:
            "Use SSL/TLS (port 465) or STARTTLS (port 587) whenever possible. Unencrypted plain connections require explicit confirmation and should only be used on trusted private networks.",
        },
        {
          heading: "Test Before Going Live & Automatic Fallback",
          paragraphs: [
            "Saving email settings stores your configuration in an unverified state. Click Send test email to me (up to 5 test sends per hour) to confirm end-to-end delivery to your own inbox before live traffic switches over.",
            "Once white-label is approved and your email connection is verified, your clients' invitations, sign-in notices, and client billing emails go through your connected provider. If repeated delivery errors occur later, status moves to Not working and emails automatically fall back to the default platform sender so critical login codes and notices are never lost.",
          ],
          steps: [
            "Select your SMTP preset or HTTP Email service under Settings → Email.",
            "Enter your credentials, From address, and optional From name / Reply-to.",
            "Configure SPF and DKIM records at your email provider so emails avoid spam folders.",
            "Click Save, then click Send test email to me and confirm receipt in your inbox.",
          ],
          note: "We do not modify your domain DNS records automatically — manage SPF and DKIM directly in your email provider or DNS host.",
        },
      ],
    },
    {
      title: "Managing Client Workspaces (Agency Portal)",
      slug: "managing-client-workspaces",
      description:
        "Invite new or existing clients, view delivery metrics, access client workspaces as admin, and understand audit controls.",
      sections: [
        {
          paragraphs: [
            "Agency/parent administrators see a Clients entry in the main left sidebar. The Clients dashboard tracks all linked client workspaces and lets you invite new accounts or connect existing ones.",
          ],
        },
        {
          heading: "Invite a New Client or Link an Existing Workspace",
          paragraphs: [
            "Click Invite client on the Clients page and enter the client admin's email address. Invitations remain valid for 7 days and clearly state the read and admin access granted upon acceptance.",
            "If the invited person does not have an account yet, accepting the invitation creates their user account, organization, and parent link together. If an organization admin signs in with an existing workspace, they can link that existing workspace directly while keeping all of their contacts, conversations, team members, and WhatsApp connection intact.",
          ],
        },
        {
          heading: "Monitor Metrics, Messages & Open as Admin",
          paragraphs: [
            "Use the date range selector (Last 7 days, Last 30 days, or Last 90 days) on the Clients dashboard to inspect aggregate totals and per-client rows.",
            "Click any client workspace to inspect detailed counts — Sent, Delivered, Read, Failed, Received, Failure rate, Last activity, and WhatsApp connected status — alongside recent message previews or the Open as admin action to enter that workspace directly.",
          ],
          note: "Every time an agency team member opens a client account as admin or views a client's message history, an entry (actor name, time, and count) is logged and visible to the client's administrators.",
        },
        {
          heading: "Client Visibility & Unlinking",
          paragraphs: [
            "Client organization admins can open Settings → Account Details at any time to see the Linked organizations card showing their parent company, recent admin sessions, recent message reads, and any past parent history.",
            "A client admin can click Leave to unlink immediately, or a parent admin can click Remove client from the client detail page. Unlinking immediately ends parent read and admin access while keeping the client workspace and all its data intact.",
          ],
        },
      ],
    },
  ],
};
