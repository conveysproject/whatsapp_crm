import type { DocCategory } from "../types";

export const trustScore: DocCategory = {
  title: "Trust Score",
  slug: "trust-score",
  description: "Understand and improve your organization's WhatsApp account health score.",
  icon: "⭐",
  colorHex: "#B45309",
  bgHex: "#FEF3C7",
  articles: [
    {
      title: "What is Trust Score?",
      slug: "what-is-trust-score",
      description: "How WBMSG calculates your WhatsApp account health and what the score means.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/trust-score/trust-score.png",
            alt: "WBMSG Trust Score health gauge",
            caption: "Trust Score dashboard — overall 0–100 score, breakdown bars, and recommendations",
          },
        },
        {
          paragraphs: [
            "WBMSG calculates a Trust Score between 0 and 100 for your organization's WhatsApp account. The score is displayed as a large circular gauge on the Trust Score page.",
          ],
        },
        {
          heading: "Grade Labels",
          paragraphs: [
            "Excellent — 80 and above",
            "Good — 60 to 79",
            "Fair — 40 to 59",
            "Needs Attention — below 40",
          ],
        },
        {
          heading: "Score Breakdown",
          paragraphs: [
            "The score is divided into categories. Each category shows your current score out of its maximum with a progress bar:",
            "Response Time — how quickly your team responds to customer messages.",
            "Message Quality — the relevance and quality of outbound messages.",
            "Compliance — adherence to WhatsApp policies and opt-out rules.",
            "Other engagement signals — additional factors such as read rates and conversation resolution.",
          ],
        },
        {
          heading: "Recommendations & History",
          paragraphs: [
            "Below the score breakdown, WBMSG shows an actionable list of recommendations to improve your score. Each recommendation links to the relevant settings page.",
            "A trend chart shows your Trust Score history over time so you can see whether your score is improving or declining.",
          ],
        },
        {
          note: "Trust Score reflects your account's health with Meta. A low score can affect message delivery rates and may trigger Meta restrictions on your WhatsApp Business Account.",
        },
        {
          heading: "Why Trust Score Matters Before Scaling Volume",
          paragraphs: [
            "Maintaining an Excellent or Good score protects your WABA quality rating inside Meta Business Manager and prevents temporary messaging tier throttles during major product launches or festive broadcasts.",
            "Whenever your trend chart dips toward Fair, click directly into the recommendations panel to fix overdue replies, retire low-engagement templates, or remove bounced mobile numbers before sending your next campaign.",
          ],
        },
      ],
    },
    {
      title: "Improving Your Trust Score",
      slug: "improving-trust-score",
      description: "Specific actions you can take in each category to raise your Trust Score.",
      sections: [
        {
          heading: "Response Time",
          paragraphs: [
            "Respond to customer messages faster. Even a brief acknowledgement reduces your average response time.",
            "Set up Auto-Replies so customers receive an instant response when no agent is available, including outside business hours.",
          ],
        },
        {
          heading: "Message Quality",
          paragraphs: [
            "Avoid sending spammy or irrelevant content. Only send messages customers expect to receive.",
            "Use approved WhatsApp message templates for outbound marketing and transactional messages.",
            "Do not send unsolicited bulk messages to contacts who have not opted in.",
          ],
        },
        {
          heading: "Compliance",
          paragraphs: [
            "Honor opt-out requests immediately — if a contact asks to stop receiving messages, do not message them again.",
            "Do not attempt to message contacts who have blocked your number.",
          ],
        },
        {
          heading: "Weekly Health Routine",
          paragraphs: [
            "Your Trust Score is refreshed daily, so improvements you make today will be reflected within 24 hours.",
            "Make it a weekly habit to review Campaign Logs for failed sends, prune invalid contacts, and monitor conversation resolution times under Analytics > Team. Consistent responsiveness paired with clean segmented audiences keeps both Trust Score and Meta quality ratings solidly green.",
          ],
        },
        {
          tip: "Enable an Out-of-Office auto-reply so customers always get a response even outside business hours — this directly improves your Response Time score.",
        },
      ],
    },
  ],
};
