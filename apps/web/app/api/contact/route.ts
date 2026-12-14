import { NextRequest, NextResponse } from "next/server";
import { isHoneypotTriggered, verifyTurnstileToken } from "@WBMSG/shared";
import { clientIp, requireSameOrigin } from "../../../lib/auth/bff";
import { sendMail } from "../../../lib/mail";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const cur = rateBuckets.get(ip);
  if (!cur || cur.resetAt < now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (cur.count >= RATE_LIMIT_MAX) return false;
  cur.count += 1;
  return true;
}

export function _resetContactRateLimitForTests(): void {
  rateBuckets.clear();
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!requireSameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const ip = clientIp(req) ?? "unknown";
  if (!checkIpRateLimit(ip)) {
    return NextResponse.json({ error: "Too many requests, please try again later." }, { status: 429 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const body = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  if (isHoneypotTriggered(body["hp"])) {
    return NextResponse.json({ error: "Please complete the security check and try again." }, { status: 400 });
  }
  if (!(await verifyTurnstileToken(body["turnstileToken"], ip))) {
    return NextResponse.json({ error: "Please complete the security check and try again." }, { status: 400 });
  }

  const name = typeof body["name"] === "string" ? body["name"].trim() : "";
  const email = typeof body["email"] === "string" ? body["email"].trim() : "";
  const topic = typeof body["topic"] === "string" ? body["topic"].trim() : "General";
  const message = typeof body["message"] === "string" ? body["message"].trim() : "";

  if (!name || !email || !message) {
    return NextResponse.json({ error: "Name, email, and message are required." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || name.length > 120 || message.length > 2000) {
    return NextResponse.json({ error: "Please enter a valid email and message (max 2000 characters)." }, { status: 400 });
  }

  const toEmail = process.env["CONTACT_TO_EMAIL"]?.trim() || "info@conveys.in";
  try {
    await sendMail({
      to: toEmail,
      replyTo: email,
      fromName: "WBMSG Support Form",
      subject: `[WBMSG Contact · ${topic}] ${name}`,
      html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p>
<p><strong>Email:</strong> ${escapeHtml(email)}</p>
<p><strong>Topic:</strong> ${escapeHtml(topic)}</p>
<p><strong>Message:</strong></p>
<p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    const status = msg.includes("SMTP not configured") ? 503 : 500;
    return NextResponse.json({ error: "Unable to send your message right now. Please email info@conveys.in." }, { status });
  }

  return NextResponse.json({ ok: true });
}
