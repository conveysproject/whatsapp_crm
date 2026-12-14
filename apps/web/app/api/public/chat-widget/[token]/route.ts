import { type NextRequest, NextResponse } from "next/server";

const API_URL = (process.env["API_URL"] ?? process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:4000").replace(/\/$/, "");
const TOKEN_RE = /^[a-zA-Z0-9_-]{8,64}$/;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function OPTIONS(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext): Promise<NextResponse> {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Not found" } },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  try {
    const upstream = await fetch(`${API_URL}/v1/public/chat-widget/${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    const body = await upstream.text();
    const headers: Record<string, string> = {
      ...CORS_HEADERS,
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
    };
    if (upstream.ok) {
      headers["Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300";
    } else {
      headers["Cache-Control"] = "no-store";
    }
    return new NextResponse(body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json(
      { error: { code: "UPSTREAM_UNAVAILABLE", message: "Widget service unavailable" } },
      { status: 502, headers: CORS_HEADERS }
    );
  }
}
