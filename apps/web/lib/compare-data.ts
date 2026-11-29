export interface CompetitorComparison {
  slug: "wati-alternative" | "interakt-alternative" | "aisensy-alternative" | "doubletick-alternative";
  competitor: string;
  shortTag: string;
  headline: string;
  subheadline: string;
  seoTitle: string;
  seoDescription: string;
  positioning: string;
  competitorPricingSummary: string;
  competitorMarkupSummary: string;
  competitorSeatSummary: string;
  wbmsgAdvantages: string[];
  rows: Array<{
    criterion: string;
    wbmsg: string;
    competitorValue: string;
  }>;
  faqs: Array<{ q: string; a: string }>;
}

/**
 * Side-by-side comparison profiles comparing WBMSG against leading WhatsApp Business API
 * & CRM providers in India using publicly documented pricing structures and Meta India rates.
 */
export const COMPETITORS: CompetitorComparison[] = [
  {
    slug: "wati-alternative",
    competitor: "Wati",
    shortTag: "vs Wati",
    headline: "Looking for a Wati Alternative in India? Pay Zero Meta Markup.",
    subheadline:
      "Stop paying per-agent seat upgrades and ~15–20% message markups. WBMSG connects directly to the official Meta Cloud API with unlimited team members and zero markup.",
    seoTitle: "Wati Alternative India — 0% Meta Markup & Unlimited Agents",
    seoDescription:
      "Compare WBMSG vs Wati for Indian businesses: 0% markup on Meta WhatsApp rates, unlimited agent seats on every workspace, shared inbox, AI replies, and Kanban CRM.",
    positioning: "Support-focused global BSP with tiered seat caps and quarterly plans",
    competitorPricingSummary: "Typically ~₹2,699–₹6,499+/mo (often billed quarterly)",
    competitorMarkupSummary: "~15–20% margin over base Meta conversation rates",
    competitorSeatSummary: "Lower plans limit agent seats; growing teams pay per extra user",
    wbmsgAdvantages: [
      "0% markup on Meta rates — pay Meta directly for Marketing, Utility & Authentication conversations.",
      "Unlimited team members on every account — add your whole support and sales floor for ₹0/seat.",
      "AI Smart Replies, AI Intent Matching, Visual Flow Builder & Deals Kanban included with zero feature paywalls.",
      "Free monthly message allowance and volume-capped postpaid monthly billing, hosted in India (ap-south-1).",
    ],
    rows: [
      { criterion: "Meta message markup", wbmsg: "0% markup (direct Meta rates)", competitorValue: "Typical ~15–20% BSP markup" },
      { criterion: "Team / agent seats", wbmsg: "Unlimited on every account", competitorValue: "Seat caps on base tiers; extra cost per user" },
      { criterion: "Included support replies", wbmsg: "Never counted toward WBMSG usage", competitorValue: "Plan / conversation tier dependent" },
      { criterion: "Shared inbox & team routing", wbmsg: "Included (Open/Pending/Resolved, labels, canned replies)", competitorValue: "Included (advanced routing gated on higher tiers)" },
      { criterion: "Visual flow builder & AI replies", wbmsg: "Included on every workspace", competitorValue: "Tier-gated flow/AI limits & add-ons" },
      { criterion: "Built-in Deals Kanban CRM", wbmsg: "Included with custom pipelines & timeline", competitorValue: "Requires external CRM integrations" },
      { criterion: "Billing model", wbmsg: "Free allowance + capped monthly usage", competitorValue: "Tiered subscriptions, often quarterly" },
    ],
    faqs: [
      {
        q: "Can I migrate my existing WhatsApp Business number from Wati to WBMSG?",
        a: "Yes. Because both platforms run on the official Meta WhatsApp Business API, you can port your existing verified phone number cleanly through Meta Embedded Signup in minutes while keeping your number and business display name.",
      },
      {
        q: "Why does WBMSG charge zero markup on Meta messages?",
        a: "Meta bills you directly at its published India rates (~₹0.8631 Marketing, ~₹0.1150 Utility/Authentication). WBMSG bills only transparent monthly platform usage capped by volume band — with 500 free messages every month and support replies never counted.",
      },
      {
        q: "Are there extra charges when I invite 10 or 25 support agents?",
        a: "No. Every WBMSG workspace includes unlimited team members with Admin, Manager, Agent, and Viewer roles at no per-seat fee.",
      },
    ],
  },
  {
    slug: "interakt-alternative",
    competitor: "Interakt",
    shortTag: "vs Interakt",
    headline: "A Simpler Interakt Alternative Built for Both Sales & Support Teams.",
    subheadline:
      "Keep all your features unlocked from day one — shared team inbox, broadcast analytics, AI smart replies, and visual Kanban deal pipelines with 0% Meta markup.",
    seoTitle: "Interakt Alternative India — Full CRM & 0% Meta Markup",
    seoDescription:
      "Compare WBMSG vs Interakt for Indian SMBs: 0% markup on Meta messages, built-in Deals Kanban CRM, visual flow builder, AI smart replies, and unlimited contacts.",
    positioning: "D2C & e-commerce BSP with tiered marketing rate cards and plans",
    competitorPricingSummary: "Tiered monthly/quarterly plans (~₹749–₹2,799+/mo)",
    competitorMarkupSummary: "Lower plans carry message markup; lowest rates require top Enterprise tiers",
    competitorSeatSummary: "Unlimited seats on select plans; advanced features gated by tier",
    wbmsgAdvantages: [
      "Zero Meta message markup at every volume — not locked behind Enterprise plans.",
      "Built-in multi-pipeline Kanban Deals CRM alongside shared inbox and contact segmentation.",
      "No feature paywalls: flows, auto-replies, canned shortcuts, AI smart replies, and REST API included.",
      "Postpaid volume bands with a hard monthly cap and usage alerts before moving tiers.",
    ],
    rows: [
      { criterion: "Meta message markup", wbmsg: "0% markup from message #1", competitorValue: "Tiered (~₹0.97+ on entry plans vs Meta ₹0.8631)" },
      { criterion: "Sales CRM & Deal Kanban", wbmsg: "Native custom pipelines & slide-over deals", competitorValue: "Primarily e-commerce catalog & order notifications" },
      { criterion: "AI smart replies & intent flows", wbmsg: "Included for every workspace", competitorValue: "Higher plans / add-on workflow tiers" },
      { criterion: "Team seats & role permissions", wbmsg: "Unlimited members + Admin/Manager/Agent/Viewer RBAC", competitorValue: "Unlimited on select tiers; RBAC varies" },
      { criterion: "Free monthly allowance", wbmsg: "Free monthly messages, no card required", competitorValue: "Trial only, paid plan required afterwards" },
      { criterion: "Data residency", wbmsg: "Hosted in India (AWS ap-south-1)", competitorValue: "Cloud-hosted" },
    ],
    faqs: [
      {
        q: "How does WBMSG pricing differ from Interakt for small businesses?",
        a: "Interakt discounts message markups mainly on higher Enterprise plans. WBMSG passes Meta's base rates directly with 0% markup at every volume and includes a free monthly allowance before capped monthly billing kicks in.",
      },
      {
        q: "Is WBMSG better for non-Shopify service and B2B businesses?",
        a: "Yes. While Interakt emphasizes Shopify/WooCommerce store notifications, WBMSG pairs the official WhatsApp Team Inbox with custom Contact Segments, a drag-and-drop Kanban Deals CRM, and AI intent automation tailored for Indian SMB sales and service teams.",
      },
    ],
  },
  {
    slug: "aisensy-alternative",
    competitor: "AiSensy",
    shortTag: "vs AiSensy",
    headline: "Switch from AiSensy Wallet Markups to Direct Meta Pricing.",
    subheadline:
      "High-volume broadcast senders shouldn't lose 25%+ per message to prepaid wallet markups or pay extra add-ons for chatbots and team seats.",
    seoTitle: "AiSensy Alternative — Save ~20–26% Per Broadcast with 0% Markup",
    seoDescription:
      "Compare WBMSG vs AiSensy: eliminate prepaid marketing message markups (~₹1.09 vs Meta base rates), unlock unlimited team members, AI replies, and visual flow automation.",
    positioning: "Broadcast & CTWA marketing platform with prepaid wallet pricing and add-ons",
    competitorPricingSummary: "~₹1,500+/mo base plans + separate Flow Builder / AI / agent add-ons",
    competitorMarkupSummary: "~₹1.09/marketing message wallet rate (~26% over Meta ₹0.8631 base)",
    competitorSeatSummary: "Extra agent seats and visual chatbot flows often require paid add-ons",
    wbmsgAdvantages: [
      "Save ~₹0.22+ on every single marketing broadcast in India by paying Meta directly at 0% markup.",
      "Visual Flow Builder, Basic Automation, Auto-Replies, and Team Inbox are built in — not paid add-ons.",
      "Unlimited contacts and unlimited team agents with same-team visibility controls.",
      "Support replies are never counted toward WBMSG monthly message volume.",
    ],
    rows: [
      { criterion: "India marketing rate", wbmsg: "Direct Meta base rate (0% markup)", competitorValue: "Prepaid wallet ~₹1.09/msg (~26% markup)" },
      { criterion: "Visual flow builder", wbmsg: "Included on every workspace", competitorValue: "Add-on or higher-tier plan" },
      { criterion: "Team seats", wbmsg: "Unlimited team members included", competitorValue: "Limited seats on starter plans; paid extra agents" },
      { criterion: "Wallet lock-in", wbmsg: "No prepaid markup wallet — pay Meta directly", competitorValue: "Prepaid message credit wallet required" },
      { criterion: "Support replies", wbmsg: "Never counted by WBMSG", competitorValue: "Conversation / credit wallet rules" },
      { criterion: "Deals & CRM pipeline", wbmsg: "Native Kanban board + timeline", competitorValue: "Tag/attribute tracking only" },
    ],
    faqs: [
      {
        q: "How much can I save moving from AiSensy if I send 25,000+ marketing messages/month?",
        a: "At ~₹1.09 per marketing message vs Meta's ~₹0.8631 India rate, a ~₹0.22+ markup adds over ₹5,500/month in hidden message margin alone on 25,000 broadcasts — before agent or chatbot add-ons. Use our calculator on the homepage to model your exact volume.",
      },
      {
        q: "Do I lose my Meta-approved templates when switching from AiSensy?",
        a: "When you move your WhatsApp Business Account (WABA) cleanly via Meta Embedded Signup, WBMSG syncs existing approved templates straight from Meta Business Manager.",
      },
    ],
  },
  {
    slug: "doubletick-alternative",
    competitor: "DoubleTick",
    shortTag: "vs DoubleTick",
    headline: "A Transparent DoubleTick Alternative Without Annual Lock-In.",
    subheadline:
      "Equip your entire sales and support team with unlimited seats, Kanban deal stages, broadcast campaigns, and 0% Meta markup — billed monthly with zero surprises.",
    seoTitle: "DoubleTick Alternative India — Unlimited Seats & Monthly Capped Billing",
    seoDescription:
      "Compare WBMSG vs DoubleTick: no mandatory annual lock-in or per-agent seat tax, 0% markup on Meta WhatsApp rates, AI smart replies, and visual automation flows.",
    positioning: "Mobile-first sales CRM sold primarily on annual per-team subscriptions",
    competitorPricingSummary: "Predominantly annual plans + per-agent & bot add-on tiers",
    competitorMarkupSummary: "Embedded wallet margin on top-ups",
    competitorSeatSummary: "Agent seats bundled in small quotas; scaling sales teams raises cost quickly",
    wbmsgAdvantages: [
      "Zero annual contract lock-in and no cancellation fees — start free with no credit card.",
      "Unlimited agents on web & team inbox without per-rep seat surcharges.",
      "Native mobile companion app + full desktop Kanban CRM, flow builder, and analytics.",
      "Complete auditability with Message Log, Delivery Gaps recovery, and Trust Score monitoring.",
    ],
    rows: [
      { criterion: "Contract & billing", wbmsg: "Monthly capped usage, cancel anytime", competitorValue: "Annual upfront commitments common" },
      { criterion: "Agent seat pricing", wbmsg: "Unlimited team members (₹0/seat)", competitorValue: "Bundled user quotas; extra fee per agent" },
      { criterion: "Meta message markup", wbmsg: "0% markup (Meta billed directly)", competitorValue: "Credit wallet markup" },
      { criterion: "Sales Kanban & activity timeline", wbmsg: "Built-in multi-pipeline Kanban + timeline", competitorValue: "List/tag lead tracking" },
      { criterion: "AI smart replies & intent matching", wbmsg: "Included in inbox & flows", competitorValue: "Plan/add-on gated" },
      { criterion: "Broadcast rate-limiting & analytics", wbmsg: "Interval throttling + per-contact delivery CSV export", competitorValue: "Campaign analytics included" },
    ],
    faqs: [
      {
        q: "Does WBMSG lock me into an annual subscription?",
        a: "No. WBMSG has no contract term and no cancellation fee. Every account starts with a free monthly allowance and transparent monthly billing capped at your top band.",
      },
      {
        q: "Can my sales team manage leads and deals directly from WhatsApp conversations?",
        a: "Yes. Agents can view and edit custom contact fields, link contacts to Kanban deal stages, use canned / slash shortcuts, and log every stage move automatically in the contact timeline.",
      },
    ],
  },
];

export function findCompetitor(slug: string): CompetitorComparison | undefined {
  return COMPETITORS.find((c) => c.slug === slug);
}
