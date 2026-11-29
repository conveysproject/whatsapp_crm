import type { DocCategory } from "../types";

export const campaigns: DocCategory = {
  title: "Campaigns",
  slug: "campaigns",
  description:
    "Broadcast messages to multiple contacts at once using WhatsApp templates or custom text.",
  icon: "📢",
  colorHex: "#B45309",
  bgHex: "#FEF3C7",
  articles: [
    {
      title: "What Are Campaigns?",
      slug: "what-are-campaigns",
      description:
        "Understand how broadcast campaigns work on WhatsApp and when to use them.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/campaigns/campaigns-list.png",
            alt: "WBMSG campaigns list",
            caption: "The Campaigns page — view all broadcasts by status",
          },
        },
        {
          heading: "Campaigns",
          paragraphs: [
            "A campaign is a broadcast message sent to multiple contacts at once.",
            "There are two campaign types: Template-based (uses a Meta-approved template) and Text-based (custom text with optional media).",
            "Meta requires template-based messages when messaging contacts outside the 24-hour customer service window. If a contact has messaged you within the last 24 hours, you can use a text-based campaign.",
          ],
        },
        {
          heading: "Campaign Status Tabs",
          paragraphs: [
            "The Campaigns page organises campaigns into status tabs: All, Draft, Upcoming, Running, Paused, Completed, Aborted, and Archived.",
          ],
        },
        {
          heading: "Best Practices Before Launching",
          paragraphs: [
            "Unlike bulk email blasts, WhatsApp campaigns directly affect your Meta quality rating and Workspace Trust Score. Sending relevant messages to opted-in audiences keeps read rates high and prevents users from marking your number as spam.",
            "Always segment contacts using tags, lead statuses, or dynamic contact filters rather than broadcasting identical offers to your entire database. Test formatting and variable placeholders on an internal test group before scheduling larger sends.",
          ],
          tip: "Use Template-based campaigns for announcements, festival offers, renewal reminders, and order alerts whenever recipients may not have replied within the past 24 hours.",
        },
      ],
    },
    {
      title: "Creating a Campaign",
      slug: "create-campaign",
      description: "Step-by-step guide to setting up and launching a campaign.",
      sections: [
        {
          image: {
            src: "/docs/screenshots/campaigns/create-campaign.png",
            alt: "WBMSG new campaign builder",
            caption: "Campaign creation — pick template or text mode, audience segment, and pacing",
          },
        },
        {
          heading: "Steps",
          steps: [
            "Go to Campaigns > New Campaign.",
            "Enter a Campaign name.",
            "Choose campaign type: Template-based or Text-based.",
            "If Template-based: select an approved template, then map template variables to contact fields.",
            "If Text-based: write your custom message text and optionally add media.",
            "Select recipients — choose from: Segment, Contact Groups (multi-select), or Contact Labels (multi-select).",
            "Set schedule: Send Immediately or pick a date and time.",
            "Optionally set a Message Interval to rate-limit delivery (e.g. 1 message per second).",
            "Review and launch.",
          ],
          tip: "Use Segments for the most precise audience targeting — you can build complex filter rules per segment.",
          warning:
            "Only contacts with WhatsApp Opt-out set to false will receive messages.",
        },
        {
          heading: "Variable Mapping & Delivery Pacing",
          paragraphs: [
            "When mapping variables like first name, city, or order ID in a template campaign, make sure every mapped contact field either contains clean values or defines a safe fallback word such as 'Customer' so no recipient receives awkward spacing.",
            "Using the Message Interval option spreads outbound dispatches evenly across minutes instead of blasting Meta endpoints all at once. Smoother pacing protects your WABA quality rating and helps live support agents handle incoming customer replies comfortably as they start arriving.",
          ],
        },
      ],
    },
    {
      title: "Managing Campaigns",
      slug: "campaign-actions",
      description:
        "Edit, pause, resume, archive, and track the status of your campaigns.",
      sections: [
        {
          heading: "Campaign List",
          paragraphs: [
            "The campaigns list shows: Name, Scheduled time, Status badge, and available Actions.",
            "Click a campaign name to open its details page.",
          ],
        },
        {
          heading: "Available Actions by Status",
          paragraphs: [
            "Draft / Upcoming: Edit, Delete.",
            "Running: Pause, Abort.",
            "Paused: Resume, Abort.",
            "Completed / Aborted: Archive.",
            "Archived: Unarchive.",
            "Any status: View details.",
          ],
        },
        {
          heading: "Operational Controls During Live Sends",
          paragraphs: [
            "If agents notice an unexpected reply spike or a typo in a running campaign's context, click Pause immediately from the Campaigns list to halt remaining dispatches while keeping already queued receipts intact. From there, inspect the details screen before deciding whether to Resume or Abort.",
            "Keep Draft and Upcoming queues tidy by updating scheduled announcements before their dispatch timestamp, and Archive older Completed campaigns once your monthly performance reporting is finished so operators see active initiatives immediately.",
          ],
          note: "Archiving a campaign hides it from default active operational tabs without deleting historical delivery metrics or CSV logs.",
        },
      ],
    },
    {
      title: "Campaign Logs & Analytics",
      slug: "campaign-analytics",
      description:
        "Track delivery status, measure engagement, and export logs for every campaign.",
      sections: [
        {
          heading: "Details Page",
          paragraphs: [
            "Open a campaign to see its details page: recipient count, scheduled time, status, and a message preview.",
            "Aggregate metrics shown: sent count, delivery stats, and read stats.",
          ],
        },
        {
          heading: "Delivery Statuses Per Contact",
          paragraphs: [
            "Each recipient has an individual delivery status: Sent, Delivered, Read, Replied, or Failed.",
            "Failed messages show the reason (e.g. invalid number, contact blocked your account).",
          ],
        },
        {
          heading: "Exporting Logs",
          paragraphs: [
            "Export the full campaign log as a CSV from the campaign details page.",
          ],
        },
        {
          heading: "Using Logs to Clean Your List & Improve ROI",
          paragraphs: [
            "Review Sent versus Delivered and Read conversion ratios after every broadcast. Low delivery rates usually highlight invalid mobile number formats or stale inactive numbers in your CSV upload, whereas high Delivered but low Read rates point to weak template headers.",
            "Export the campaign log CSV regularly to filter Failed entries and remove unreachable phone numbers from future segments. Note that WhatsApp users who disable read receipts are counted under Delivered rather than Read, so Replied count is often the strongest purchase-intent signal.",
          ],
        },
      ],
    },
  ],
};
