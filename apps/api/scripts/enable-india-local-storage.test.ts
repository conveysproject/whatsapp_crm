import { describe, it, expect, vi } from "vitest";
import { parseArgs, runEnableIndiaStorage, type OrgTarget, type ScriptDb } from "./enable-india-local-storage.js";

function makeDb(targets: OrgTarget[]) {
  const upserts: Array<{ orgId: string; kv: Record<string, string> }> = [];
  const db: ScriptDb = {
    loadTargets: vi.fn(async () => targets),
    upsertSettings: vi.fn(async (orgId, kv) => { upserts.push({ orgId, kv }); }),
  };
  return { db, upserts };
}

describe("parseArgs", () => {
  it("defaults to dry-run for all orgs", () => {
    expect(parseArgs([])).toEqual({ apply: false, org: undefined, pin: undefined });
  });

  it("rejects --pin without --org", () => {
    expect(() => parseArgs(["--pin", "123456"])).toThrow("--pin can only be used together with --org");
  });

  it("parses --org, --pin, and --apply", () => {
    expect(parseArgs(["--org", "org-1", "--pin", "654321", "--apply"])).toEqual({
      apply: true,
      org: "org-1",
      pin: "654321",
    });
  });
});

describe("runEnableIndiaStorage", () => {
  it("dry-run classifies already_in, skipped_coexistence, needs_pin, eligible_reregister, and eligible_settings_only without writing", async () => {
    const targets: OrgTarget[] = [
      { id: "o-1", name: "Already IN", phoneNumberId: "pn-1", wabaAccessToken: "tok-1", settings: {} },
      { id: "o-2", name: "Coexistence", phoneNumberId: "pn-2", wabaAccessToken: "tok-2", settings: {} },
      { id: "o-3", name: "Needs PIN", phoneNumberId: "pn-3", wabaAccessToken: "tok-3", settings: {} },
      { id: "o-4", name: "Ready Rereg", phoneNumberId: "pn-4", wabaAccessToken: "tok-4", settings: { wa_register_pin: "123456" } },
      { id: "o-5", name: "Unreg", phoneNumberId: "pn-5", wabaAccessToken: "tok-5", settings: {} },
      { id: "o-6", name: "No WA", phoneNumberId: null, wabaAccessToken: null, settings: {} },
    ];
    const { db, upserts } = makeDb(targets);

    const fetchFn = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/pn-1?")) return new Response(JSON.stringify({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: false }), { status: 200 });
      if (u.includes("/pn-1/settings")) return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" } }), { status: 200 });

      if (u.includes("/pn-2?")) return new Response(JSON.stringify({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: true }), { status: 200 });
      if (u.includes("/pn-2/settings")) return new Response(JSON.stringify({ error: { message: "Unsupported" } }), { status: 400 });

      if (u.includes("/pn-3?")) return new Response(JSON.stringify({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: false }), { status: 200 });
      if (u.includes("/pn-3/settings")) return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }), { status: 200 });

      if (u.includes("/pn-4?")) return new Response(JSON.stringify({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: false }), { status: 200 });
      if (u.includes("/pn-4/settings")) return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }), { status: 200 });

      if (u.includes("/pn-5?")) return new Response(JSON.stringify({ status: "PENDING", platform_type: "NOT_APPLICABLE", is_on_biz_app: false }), { status: 200 });
      if (u.includes("/pn-5/settings")) return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }), { status: 200 });

      return new Response("{}", { status: 404 });
    }) as unknown as typeof fetch;

    const { results, counts } = await runEnableIndiaStorage(db, { apply: false }, fetchFn, () => undefined);
    expect(results.map((r) => [r.orgId, r.outcome])).toEqual([
      ["o-1", "already_in"],
      ["o-2", "skipped_coexistence"],
      ["o-3", "needs_pin"],
      ["o-4", "eligible_reregister"],
      ["o-5", "eligible_settings_only"],
      ["o-6", "not_connected"],
    ]);
    expect(counts).toEqual({
      already_in: 1,
      skipped_coexistence: 1,
      needs_pin: 1,
      eligible_reregister: 1,
      eligible_settings_only: 1,
      not_connected: 1,
    });
    expect(upserts).toEqual([]);
  });

  it("apply mode deregisters, enables IN settings, re-registers, and persists vendor_settings", async () => {
    const targets: OrgTarget[] = [
      { id: "o-4", name: "Ready Rereg", phoneNumberId: "pn-4", wabaAccessToken: "tok-4", settings: { wa_register_pin: "654321" } },
      { id: "o-5", name: "Unreg", phoneNumberId: "pn-5", wabaAccessToken: "tok-5", settings: {} },
    ];
    const { db, upserts } = makeDb(targets);
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];

    const fetchFn = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      const u = String(url);
      const method = init?.method ?? "GET";
      calls.push({ url: u, method, body: init?.body ? JSON.parse(init.body) : undefined });

      if (method === "GET" && u.includes("/pn-4?")) return new Response(JSON.stringify({ status: "CONNECTED", platform_type: "CLOUD_API", is_on_biz_app: false }), { status: 200 });
      if (method === "GET" && u.includes("/pn-4/settings")) return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }), { status: 200 });
      if (method === "POST" && u.includes("/pn-4/")) return new Response(JSON.stringify({ success: true }), { status: 200 });

      if (method === "GET" && u.includes("/pn-5?")) return new Response(JSON.stringify({ status: "PENDING", platform_type: "NOT_APPLICABLE", is_on_biz_app: false }), { status: 200 });
      if (method === "GET" && u.includes("/pn-5/settings")) return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_DISABLED" } }), { status: 200 });
      if (method === "POST" && u.includes("/pn-5/settings")) return new Response(JSON.stringify({ success: true }), { status: 200 });

      return new Response("{}", { status: 404 });
    }) as unknown as typeof fetch;

    const { results } = await runEnableIndiaStorage(db, { apply: true }, fetchFn, () => undefined);
    expect(results.map((r) => [r.orgId, r.outcome])).toEqual([
      ["o-4", "enabled_reregistered"],
      ["o-5", "enabled_settings_only"],
    ]);
    expect(calls.filter((c) => c.method === "POST").map((c) => c.url.split("/").slice(-2).join("/"))).toEqual([
      "pn-4/deregister",
      "pn-4/settings",
      "pn-4/register",
      "pn-5/settings",
    ]);
    expect(upserts).toEqual([
      {
        orgId: "o-4",
        kv: { data_localization_status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN", wa_register_pin: "654321" },
      },
      {
        orgId: "o-5",
        kv: { data_localization_status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" },
      },
    ]);
  });

  it("completes /register when IN storage is already configured but Meta status is DISCONNECTED", async () => {
    const targets: OrgTarget[] = [
      { id: "o-7", name: "Disconnected IN", phoneNumberId: "pn-7", wabaAccessToken: "tok-7", settings: {} },
    ];
    const { db, upserts } = makeDb(targets);
    const posts: Array<{ url: string; body: unknown }> = [];

    const fetchFn = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      const u = String(url);
      const method = init?.method ?? "GET";
      if (method === "GET" && u.includes("/pn-7?")) {
        return new Response(JSON.stringify({ status: "DISCONNECTED", platform_type: "CLOUD_API", is_on_biz_app: false }), { status: 200 });
      }
      if (method === "GET" && u.includes("/pn-7/settings")) {
        return new Response(JSON.stringify({ storage_configuration: { status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN" } }), { status: 200 });
      }
      if (method === "POST") {
        posts.push({ url: u, body: init?.body ? JSON.parse(init.body) : undefined });
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    }) as unknown as typeof fetch;

    const { results } = await runEnableIndiaStorage(db, { apply: true, org: "o-7", pin: "123456" }, fetchFn, () => undefined);
    expect(results.map((r) => [r.orgId, r.outcome])).toEqual([["o-7", "enabled_reregistered"]]);
    expect(posts).toEqual([
      {
        url: "https://graph.facebook.com/v25.0/pn-7/register",
        body: { messaging_product: "whatsapp", pin: "123456" },
      },
    ]);
    expect(upserts).toEqual([
      {
        orgId: "o-7",
        kv: { data_localization_status: "IN_COUNTRY_STORAGE_ENABLED", data_localization_region: "IN", wa_register_pin: "123456" },
      },
    ]);
  });
});
