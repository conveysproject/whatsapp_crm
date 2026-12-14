import { auth } from "@/lib/auth/server";
import { bffClientHeaders } from "@/lib/auth/bff";
import { NextResponse } from "next/server";

const API_URL = process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:4000";

export async function POST(request: Request): Promise<NextResponse> {
  const { getToken } = await auth();
  const token = await getToken();
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json();

  const res = await fetch(`${API_URL}/v1/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...bffClientHeaders(request),
    },
    body: JSON.stringify(body),
  });

  const data: unknown = await res.json();
  if (!res.ok) {
    const errObj = (data as { error?: unknown } | null)?.error;
    if (errObj && typeof errObj === "object") {
      const e = errObj as { code?: string; message?: string };
      return NextResponse.json(
        { error: e.message ?? "Registration failed", ...(e.code ? { code: e.code } : {}) },
        { status: res.status },
      );
    }
    return NextResponse.json(
      { error: typeof errObj === "string" ? errObj : "Registration failed" },
      { status: res.status },
    );
  }

  return NextResponse.json(data);
}
