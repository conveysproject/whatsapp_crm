import type { DocCategory } from "../types";

export const developerApi: DocCategory = {
  title: "Developer API",
  slug: "developer-api",
  description:
    "Send WhatsApp messages programmatically, manage Meta templates, verify webhook callbacks, and monitor API usage.",
  icon: "🔌",
  colorHex: "#0F766E",
  bgHex: "#CCFBF1",
  articles: [
    {
      title: "Authentication & API Setup",
      slug: "authentication-and-setup",
      description:
        "Create API credentials, configure HTTP Basic authentication, and review API request guidelines.",
      sections: [
        {
          paragraphs: [
            "The WBMSG REST API lets your backend systems send WhatsApp messages, check delivery statuses, submit and manage WhatsApp templates, and receive signed status and inbound webhooks.",
            "Messages sent through the API automatically appear inside your WBMSG inbox conversations and message logs alongside agent replies so your team and systems always stay in sync.",
          ],
          note: "API access must be enabled for your workspace. If you do not see the API Credentials section under Settings → Advanced Settings, contact WBMSG support to enable API access for your account.",
        },
        {
          heading: "Create API Credentials",
          paragraphs: [
            "Workspace administrators and authorized team members can manage up to 10 active API credentials per organization. Each credential provides a unique Auth ID and a one-time Auth Token, plus optional HTTPS webhook URLs.",
          ],
          steps: [
            "Sign in to your dashboard and go to Settings → Advanced Settings.",
            "In the API Credentials card, click Create credential.",
            "Enter a recognizable Name (for example, Production Backend).",
            "Optionally enter a Callback URL (HTTPS) for delivery status events and an Inbound URL (HTTPS) to forward incoming WhatsApp messages.",
            "Copy and store both the Auth ID and Auth Token immediately — for security, the Auth Token is shown only once when created or rotated.",
          ],
          warning:
            "Keep your Auth Token strictly server-side and never embed it in browser apps, mobile binaries, or public repositories. Use Rotate in Settings to issue a replacement token at any time, or Revoke to disable a key immediately.",
        },
        {
          heading: "API Base URL & HTTP Basic Auth",
          paragraphs: [
            "Your exact API base URL is shown inside the credential reveal dialog right after you create or rotate a key, following the path /v1/Account/{auth_id}/ on your workspace API host. Include Content-Type: application/json on POST requests.",
            "Authenticate every request with HTTP Basic Auth, using your Auth ID as the username and your Auth Token as the password. Ensure the Auth ID in the URL matches the Basic username.",
          ],
          codeBlocks: [
            {
              title: "Verify credentials with cURL",
              language: "bash",
              code: `curl -X GET "https://YOUR_API_HOST/v1/Account/YOUR_AUTH_ID/Message/?limit=5" \\
  -u "YOUR_AUTH_ID:YOUR_AUTH_TOKEN"`,
            },
            {
              title: "Node.js Basic Auth request example",
              language: "javascript",
              code: `const authId = process.env.WBMSG_AUTH_ID;
const authToken = process.env.WBMSG_AUTH_TOKEN;
const basic = Buffer.from(\`\${authId}:\${authToken}\`).toString("base64");

const res = await fetch(\`\${process.env.WBMSG_API_BASE}/v1/Account/\${authId}/Message/?limit=5\`, {
  headers: { Authorization: \`Basic \${basic}\` },
});
const data = await res.json();`,
            },
          ],
        },
        {
          heading: "Rate Limits & Retries",
          paragraphs: [
            "WBMSG enforces per-credential API rate limits to protect deliverability and workspace stability. If your integration exceeds the allowed request window, the API responds with HTTP 429 (Too Many Requests) and includes a Retry-After header.",
            "Design your integration to respect the Retry-After duration and use exponential backoff for transient 429 or 5xx responses.",
          ],
        },
      ],
    },
    {
      title: "Send & List WhatsApp Messages",
      slug: "send-and-list-messages",
      description:
        "Send text, template, media, location, and interactive WhatsApp messages via REST and retrieve delivery state.",
      sections: [
        {
          heading: "Endpoints",
          paragraphs: [
            "Use the Message endpoints under /v1/Account/{auth_id}/ to queue outbound WhatsApp messages and inspect API-sent message history.",
          ],
          endpoints: [
            {
              method: "POST",
              path: "/v1/Account/{auth_id}/Message/",
              summary: "Queue one or multiple WhatsApp messages (HTTP 202)",
            },
            {
              method: "GET",
              path: "/v1/Account/{auth_id}/Message/",
              summary: "List outbound API messages with pagination and filters",
            },
            {
              method: "GET",
              path: "/v1/Account/{auth_id}/Message/{message_uuid}/",
              summary: "Retrieve status and delivery details for a single message",
            },
          ],
        },
        {
          heading: "Send Message Request Body",
          paragraphs: [
            "Every POST /Message/ request requires type set to \"whatsapp\", your connected WhatsApp Business number in src, one or more E.164 recipient numbers in dst (up to 20 numbers separated by <), and exactly one payload type: text, media_urls, template, interactive, or location.",
          ],
          fields: [
            {
              name: "type",
              type: "string",
              required: true,
              description: "Must be \"whatsapp\".",
            },
            {
              name: "src",
              type: "string",
              required: true,
              description:
                "Your connected WhatsApp Business phone number in E.164 or digit format.",
            },
            {
              name: "dst",
              type: "string",
              required: true,
              description:
                "Single E.164 recipient number, or up to 20 numbers separated by '<' (each recipient receives its own message UUID).",
            },
            {
              name: "text",
              type: "string",
              required: false,
              description:
                "Text message body (up to 4,096 characters), or optional caption when sent with media_urls.",
            },
            {
              name: "media_urls",
              type: "string[]",
              required: false,
              description:
                "Array containing one public https:// media URL (images, video .mp4/.3gp/.mov, audio .mp3/.ogg/.aac/.m4a, or documents .pdf/.docx/.xlsx).",
            },
            {
              name: "template",
              type: "object",
              required: false,
              description:
                "Approved WhatsApp template object: { name, language, components? } with header, body, and button parameters.",
            },
            {
              name: "location",
              type: "object",
              required: false,
              description: "Location pin object: { latitude, longitude, name, address } (all fields required).",
            },
            {
              name: "interactive",
              type: "object",
              required: false,
              description:
                "Interactive message payload supporting reply buttons (type: \"button\"), call-to-action links (type: \"cta_url\"), or option lists (type: \"list\").",
            },
            {
              name: "url",
              type: "string",
              required: false,
              description:
                "Optional per-message https:// callback URL overriding your credential's default Callback URL.",
            },
            {
              name: "method",
              type: "string",
              required: false,
              description: "HTTP method for status callbacks: \"POST\" (default) or \"GET\".",
            },
          ],
          codeBlocks: [
            {
              title: "Send an approved WhatsApp template message",
              language: "bash",
              code: `curl -X POST "https://YOUR_API_HOST/v1/Account/YOUR_AUTH_ID/Message/" \\
  -u "YOUR_AUTH_ID:YOUR_AUTH_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "whatsapp",
    "src": "+919800000001",
    "dst": "+919811111111<+919822222222",
    "url": "https://example.com/webhooks/wbmsg-status",
    "method": "POST",
    "template": {
      "name": "order_shipped_update",
      "language": "en_US",
      "components": [
        {
          "type": "body",
          "parameters": [
            { "type": "text", "text": "Aarav" },
            { "type": "text", "text": "ORD-4821" }
          ]
        }
      ]
    }
  }'`,
            },
            {
              title: "Queued response (HTTP 202 Accepted)",
              language: "json",
              code: `{
  "api_id": "2c8d8b7e-4b3b-42b0-9f5c-34b3d209c12a",
  "message": "message(s) queued",
  "message_uuid": [
    "f1c8f0ae-6e8b-4a34-bc95-93818b8d0101",
    "04d2c771-19cd-48ab-8c04-77a9e60a0102"
  ]
}`,
            },
          ],
        },
        {
          heading: "Session Text, Media, Location & Interactive Payloads",
          paragraphs: [
            "Non-template messages (text, media_urls, location, and interactive) require an active 24-hour customer service window on WhatsApp. Use approved template messages when starting a new conversation or messaging after 24 hours.",
          ],
          codeBlocks: [
            {
              title: "Text, Media, Location & Interactive JSON payloads",
              language: "json",
              code: `// 1. Session text message
{
  "type": "whatsapp",
  "src": "+919800000001",
  "dst": "+919811111111",
  "text": "Hi! Your support ticket #4821 has been updated."
}

// 2. Media message with caption
{
  "type": "whatsapp",
  "src": "+919800000001",
  "dst": "+919811111111",
  "media_urls": ["https://cdn.example.com/invoices/inv-4821.pdf"],
  "text": "Here is your invoice PDF."
}

// 3. Location message
{
  "type": "whatsapp",
  "src": "+919800000001",
  "dst": "+919811111111",
  "location": {
    "latitude": "19.0760",
    "longitude": "72.8777",
    "name": "WBMSG Mumbai Hub",
    "address": "Bandra Kurla Complex, Mumbai 400051"
  }
}

// 4. Interactive reply buttons
{
  "type": "whatsapp",
  "src": "+919800000001",
  "dst": "+919811111111",
  "interactive": {
    "type": "button",
    "body": { "text": "Would you like to reschedule your delivery?" },
    "footer": { "text": "Reply using a button below" },
    "action": {
      "buttons": [
        { "id": "reschedule_tomorrow", "title": "Tomorrow" },
        { "id": "keep_slot", "title": "Keep Today" }
      ]
    }
  }
}`,
            },
          ],
          tip: "When a status callback URL is configured, WBMSG emits a queued event immediately upon acceptance followed by sent, delivered, and read updates as Meta reports them.",
        },
        {
          heading: "Query & Retrieve Messages",
          paragraphs: [
            "Retrieve paginated outbound API messages with GET /Message/ (up to 20 records per page) or fetch a single message by UUID. Timestamp filters (message_time__gt and message_time__lt) expect UTC values formatted as yyyy-MM-dd HH:mm:ss.",
          ],
          fields: [
            {
              name: "limit",
              type: "integer",
              required: false,
              description: "Page size from 1 to 20 (default: 20).",
            },
            {
              name: "offset",
              type: "integer",
              required: false,
              description: "Pagination offset (default: 0).",
            },
            {
              name: "message_state",
              type: "string",
              required: false,
              description: "Filter by status: queued, sent, delivered, read, failed, or undelivered.",
            },
            {
              name: "error_code",
              type: "string",
              required: false,
              description: "Filter by reported delivery error code (such as 380 or 131047).",
            },
            {
              name: "message_time__gt / __lt",
              type: "string",
              required: false,
              description: "UTC date-time bounds formatted as yyyy-MM-dd HH:mm:ss (for example, 2026-11-29 00:00:00).",
            },
          ],
          codeBlocks: [
            {
              title: "Retrieve single message response",
              language: "json",
              code: `{
  "api_id": "44c8044e-1988-46b2-bf44-1e919a502001",
  "message_uuid": "f1c8f0ae-6e8b-4a34-bc95-93818b8d0101",
  "message_direction": "outbound",
  "message_state": "delivered",
  "message_type": "whatsapp",
  "message_time": "2026-11-29 14:05:12+00:00",
  "from_number": "919800000001",
  "to_number": "919811111111",
  "units": 1,
  "total_rate": "0",
  "total_amount": "0",
  "error_code": null,
  "error_message": null,
  "conversation_id": null,
  "conversation_origin": null
}`,
            },
          ],
        },
      ],
    },
    {
      title: "Manage WhatsApp Templates via API",
      slug: "manage-templates-api",
      description:
        "Create, list, inspect, update, and delete Meta-reviewed WhatsApp message templates for your connected WABA.",
      sections: [
        {
          heading: "Template Endpoints",
          paragraphs: [
            "All template management routes take your WhatsApp Business Account ID ({waba_id}) in the URL path. You can copy your WABA ID from Settings → Account Details inside the dashboard.",
          ],
          endpoints: [
            {
              method: "POST",
              path: "/v1/Account/{auth_id}/WhatsApp/Template/{waba_id}/",
              summary: "Create a template and submit it to Meta for review",
            },
            {
              method: "GET",
              path: "/v1/Account/{auth_id}/WhatsApp/Template/{waba_id}/",
              summary: "List templates in your connected WABA (up to 20 per page)",
            },
            {
              method: "GET",
              path: "/v1/Account/{auth_id}/WhatsApp/Template/{waba_id}/{template_id}/",
              summary: "Retrieve template components, quality score, and rejection reason",
            },
            {
              method: "POST",
              path: "/v1/Account/{auth_id}/WhatsApp/Template/{waba_id}/{template_id}/",
              summary: "Edit components of an approved, rejected, or paused template",
            },
            {
              method: "DELETE",
              path: "/v1/Account/{auth_id}/WhatsApp/Template/{waba_id}/{template_id}/?name={name}",
              summary: "Delete a template from Meta and WBMSG (HTTP 204)",
            },
          ],
        },
        {
          heading: "Create & Submit Template Fields",
          paragraphs: [
            "Template submissions validate component structure and length limits before submitting your template directly to Meta for approval. Each (name, language) combination must be unique within your workspace.",
          ],
          fields: [
            {
              name: "name",
              type: "string",
              required: true,
              description: "1–512 characters using lowercase letters, numbers, and underscores only.",
            },
            {
              name: "language",
              type: "string",
              required: true,
              description: "WhatsApp locale code such as en or en_US.",
            },
            {
              name: "category",
              type: "string",
              required: true,
              description: "One of MARKETING, UTILITY, or AUTHENTICATION.",
            },
            {
              name: "components",
              type: "object[]",
              required: true,
              description:
                "Array of up to 10 components (HEADER, BODY required up to 1,024 chars, FOOTER up to 60 chars, BUTTONS up to 10). Media headers require example.header_handle.",
            },
            {
              name: "allow_category_change",
              type: "boolean",
              required: false,
              description: "Optional flag allowing Meta to automatically reclassify the template category during review.",
            },
          ],
          codeBlocks: [
            {
              title: "Create and submit a template",
              language: "bash",
              code: `curl -X POST "https://YOUR_API_HOST/v1/Account/YOUR_AUTH_ID/WhatsApp/Template/YOUR_WABA_ID/" \\
  -u "YOUR_AUTH_ID:YOUR_AUTH_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "appointment_reminder_v1",
    "language": "en_US",
    "category": "UTILITY",
    "allow_category_change": true,
    "components": [
      { "type": "HEADER", "format": "TEXT", "text": "Appointment Reminder" },
      { "type": "BODY", "text": "Hi {{1}}, your visit is confirmed for {{2}}." },
      { "type": "FOOTER", "text": "Reply STOP to opt out" }
    ]
  }'`,
            },
            {
              title: "Template submission response",
              language: "json",
              code: `{
  "api_id": "1d4c3e89-808c-4c32-a540-2a1a97bc0011",
  "status": "success",
  "message": "template submitted to meta for review",
  "template_id": "1092837465564738",
  "template_name": "appointment_reminder_v1",
  "template_status": "PENDING",
  "template_language": "en_US",
  "template_category": "UTILITY"
}`,
            },
          ],
        },
        {
          heading: "List, Edit & Delete Rules",
          paragraphs: [
            "Filter GET /WhatsApp/Template/{waba_id}/ using template_name, limit (1–20), and offset. Retrieving an individual template by ID returns quality_score and rejected_reason alongside its components.",
            "Editing components via POST /WhatsApp/Template/{waba_id}/{template_id}/ is supported for approved, rejected, or paused templates; name, language, and category cannot be changed, and the template returns to pending review after saving. Deleting via DELETE requires the ?name={template_name} query parameter to confirm the exact template being removed.",
          ],
        },
      ],
    },
    {
      title: "Webhooks & Signature Verification",
      slug: "webhooks-and-callbacks",
      description:
        "Receive signed outbound status callbacks, inbound customer messages, and workspace CRM webhook events securely.",
      sections: [
        {
          heading: "Webhook Options in WBMSG",
          paragraphs: [
            "WBMSG supports two REST API webhook endpoints configured directly on your API Credentials (plus per-message status url overrides), as well as Workspace CRM Webhook Actions for automation events.",
            "Status Callbacks (Callback URL) deliver form-encoded POST requests (or GET query parameters when method=GET is specified on send) as each API message transitions through queued, sent, delivered, read, failed, and undelivered.",
            "Inbound Message Forwarding (Inbound URL) pushes incoming WhatsApp messages from customers to your HTTPS endpoint using form-encoded fields: From, To, Text, Type (\"whatsapp\"), and MessageUUID.",
            "Workspace CRM Webhook Actions (configured under Settings → Webhook Actions) send JSON HTTP POST payloads for CRM events such as conversation created, message received, conversation resolved, deal won, and contact created.",
          ],
          note: "Public API webhook endpoints require valid public https:// URLs and must return an HTTP 2xx response within 10 seconds.",
        },
        {
          heading: "Retries & Delivery Behavior",
          paragraphs: [
            "Webhook requests do not follow HTTP redirects and time out after 10 seconds. If your endpoint returns a non-2xx status or experiences a network timeout, WBMSG automatically retries delivery with exponential backoff intervals of 60 seconds, 120 seconds, and 240 seconds.",
            "Ensure your endpoint acknowledges requests with HTTP 200 quickly and processes heavy downstream work asynchronously.",
          ],
        },
        {
          heading: "Outbound Status Callback Fields",
          paragraphs: [
            "Status callbacks include an incrementing Sequence counter and UTC timestamps so your webhook consumer can ignore stale out-of-order deliveries cleanly.",
          ],
          fields: [
            { name: "MessageUUID", type: "string", description: "Unique message UUID returned by POST /Message/." },
            { name: "From / To", type: "string", description: "Your business number digits and the recipient number." },
            { name: "Type", type: "string", description: "Set to \"whatsapp\"." },
            { name: "Status", type: "string", description: "Current state: queued, sent, delivered, read, failed, or undelivered." },
            { name: "ErrorCode / ErrorMessage", type: "string", description: "Included on failed or undelivered events when a delivery error is available." },
            { name: "Sequence", type: "string", description: "Monotonic transition sequence number for the message." },
            {
              name: "ConversationID / Origin / Expiration",
              type: "string",
              description: "WhatsApp conversation ID, origin category, and unix expiration timestamp when supplied by Meta.",
            },
          ],
        },
        {
          heading: "Verify Webhook Signatures (HMAC-SHA256)",
          paragraphs: [
            "Every Public API callback request includes X-WBMSG-Signature and X-WBMSG-Signature-Nonce headers signed with your credential's Auth Token so you can authenticate incoming webhook traffic.",
            "To verify the signature, take your exact configured webhook URL without any query string or hash fragment, append the nonce string from X-WBMSG-Signature-Nonce, compute an HMAC-SHA256 digest using your Auth Token as the key, and Base64-encode the result.",
          ],
          codeBlocks: [
            {
              title: "Verify X-WBMSG-Signature in Node.js",
              language: "javascript",
              code: `import crypto from "node:crypto";

export function verifyWbmsgWebhook({ webhookUrl, headers, authToken }) {
  const sig = headers["x-wbmsg-signature"];
  const nonce = headers["x-wbmsg-signature-nonce"];
  if (!sig || !nonce) return false;

  const baseUrl = webhookUrl.split("?")[0].split("#")[0];
  const expected = crypto
    .createHmac("sha256", authToken)
    .update(baseUrl + nonce)
    .digest("base64");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}`,
            },
          ],
        },
      ],
    },
    {
      title: "Error Codes & API Usage Analytics",
      slug: "errors-and-analytics",
      description:
        "Handle standardized API error responses, interpret WhatsApp delivery ErrorCode values, and monitor traffic in Settings.",
      sections: [
        {
          heading: "REST API Error Payload & Codes",
          paragraphs: [
            "All 4xx and 5xx REST responses follow a consistent JSON structure with an api_id reference ID, a readable error description, a machine-readable error_code, and an optional hint explaining how to resolve the request.",
          ],
          codeBlocks: [
            {
              title: "Example 400 error response",
              language: "json",
              code: `{
  "api_id": "9f82a021-38c1-44df-b2a1-5b1f0f8190aa",
  "error": "src is not the WhatsApp Business number connected to this account.",
  "error_code": "SRC_MISMATCH",
  "hint": "Set src to the connected number (ends in 0001)."
}`,
            },
          ],
          fields: [
            { name: "AUTH_MISSING / AUTH_MALFORMED", type: "401", description: "Missing or malformed HTTP Basic Authorization header." },
            { name: "AUTH_ID_MISMATCH / AUTH_INVALID", type: "401", description: "URL Auth ID does not match the Basic username, or the credential is invalid or revoked." },
            { name: "API_NOT_AVAILABLE", type: "403", description: "Public API access is not enabled for this workspace." },
            { name: "WHATSAPP_NOT_CONNECTED / SRC_MISMATCH", type: "400", description: "No active WhatsApp number is connected, or src does not match your connected number." },
            { name: "TEMPLATE_NOT_FOUND / NOT_APPROVED", type: "400 / 404", description: "Template or WABA was not found, or the template has not been approved by Meta yet." },
            { name: "TEMPLATE_PARAMS_MISMATCH", type: "400", description: "Submitted variable parameters do not match the template's defined placeholders." },
            { name: "CALLBACK_URL_INVALID", type: "400", description: "Callback URL must be a valid public https:// URL." },
            { name: "RATE_LIMITED", type: "429", description: "Request rate exceeded; pause until the Retry-After duration passes." },
            { name: "META_UNAVAILABLE / QUEUE_FAILED", type: "502 / 500", description: "Upstream WhatsApp delivery or queueing error; retry shortly and quote api_id if contacting support." },
          ],
        },
        {
          heading: "Delivery Callback Error Codes",
          paragraphs: [
            "When WhatsApp cannot deliver a message, status callbacks and GET /Message/{message_uuid}/ return an ErrorCode and explanatory ErrorMessage covering common failure causes as well as upstream Meta delivery codes.",
          ],
          fields: [
            { name: "310 (Meta 133010)", type: "delivery", description: "Sending phone number is not registered on the WhatsApp Business Platform." },
            { name: "330 (Meta 131051)", type: "delivery", description: "Unsupported WhatsApp message type." },
            { name: "340 (132001 / 15 / 16)", type: "delivery", description: "Template does not exist in that language, is unapproved, paused, or disabled." },
            { name: "350 (132000 / 05 / 12)", type: "delivery", description: "Template parameter count, length, or format does not match the approved template." },
            { name: "360 (Meta 131031)", type: "delivery", description: "WhatsApp Business Account is restricted or failed verification." },
            { name: "370 (130429 / 48 / 56)", type: "delivery", description: "Sending rate limit or quality restriction reached for this business number." },
            { name: "380 / 131047", type: "delivery", description: "Outside the 24-hour customer reply window; send an approved template message instead." },
            { name: "131049 / 131026", type: "delivery", description: "Meta frequency capping (131049) or recipient unavailable on WhatsApp (131026)." },
          ],
        },
        {
          heading: "API Usage Dashboard (/settings/api-usage)",
          paragraphs: [
            "Monitor API volume, errors, and webhook deliveries directly in WBMSG by opening Settings → Advanced Settings → View usage (/settings/api-usage).",
            "Select 24h, 7d, or 30d views to inspect total request counts, endpoint breakdowns, per-credential traffic, top failure reasons, individual failed requests, message status history, and webhook callback attempt logs.",
          ],
          tip: "When troubleshooting webhook issues, open the Callback Attempts view inside /settings/api-usage to inspect exact response status codes, failure reasons, and delivery latency.",
        },
      ],
    },
  ],
};
