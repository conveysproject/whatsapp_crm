import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

import { GET, OPTIONS } from "./route";

const ctx = (token: string) => ({ params: Promise.resolve({ token }) });

beforeEach(() => {
  fetchMock.mockReset();
});

describe("public chat-widget proxy route", () => {
  it("handles CORS preflight", () => {
    const res = OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("rejects malformed tokens without calling upstream", async () => {
    const res = await GET(new NextRequest("https://app.test/api/public/chat-widget/bad!"), ctx("bad!"));
    expect(res.status).toBe(404);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxies valid tokens with permissive CORS and edge caching", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ data: { phoneNumber: "919907072035" } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    const res = await GET(
      new NextRequest("https://app.test/api/public/chat-widget/cw_1234567890"),
      ctx("cw_1234567890")
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toContain("s-maxage=60");
  });
});
