import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { canonicalHost, CLIENT_TENANT_HEADERS, isSlug, PORTAL_ALIAS_HEADER, stripTenantHeaders } from "@/lib/portal-alias";
import { isClientOnly, isSuperUser, membershipsFrom, pickBusiness, scopesIn, todayRedirect } from "@/lib/memberships";

function makeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.sig`;
}

describe("portal-alias security & header stripping", () => {
  it("strips all client-supplied tenant headers", () => {
    const incoming = new Headers({
      host: "order.xyzcatering.com",
      "x-catering-host": "evil.geek-cater.geekatyourspot.com",
      "x-catering-business": "00000000-0000-0000-0000-000000000001",
      "x-catering-portal-alias": "spoofed.example.com",
      "x-safe-header": "keep",
    });
    const cleaned = stripTenantHeaders(incoming);
    for (const h of CLIENT_TENANT_HEADERS) {
      expect(cleaned.get(h)).toBeNull();
    }
    expect(cleaned.get("x-safe-header")).toBe("keep");
    expect(PORTAL_ALIAS_HEADER).toBe("x-catering-portal-alias");
  });

  it("canonicalizes valid hosts and rejects malformed ones", () => {
    expect(canonicalHost("Order.XYZCatering.com:443")).toBe("order.xyzcatering.com");
    expect(canonicalHost("order.xyzcatering.com.")).toBe("order.xyzcatering.com");
    expect(canonicalHost("bad host/path")).toBeNull();
    expect(isSlug("xyz-catering")).toBe(true);
    expect(isSlug("-bad")).toBe(false);
  });
});

describe("memberships, SuperUser, and role routing", () => {
  const bizA = "11111111-1111-1111-1111-111111111111";
  const bizB = "22222222-2222-2222-2222-222222222222";

  it("identifies SuperUser and allows switching to any valid business GUID", () => {
    const token = makeJwt({ sub: "u1", role: ["superuser"] });
    expect(isSuperUser(token)).toBe(true);
    expect(pickBusiness(membershipsFrom(token), bizB, true)).toBe(bizB);
    expect(scopesIn(token, bizB, true).has("catering.admin")).toBe(true);
  });

  it("routes client-only users to /portal instead of staff dashboard", () => {
    const token = makeJwt({ sub: "c1", catering_membership: [`${bizA}:catering.client`] });
    const scopes = scopesIn(token, bizA, false);
    expect(isClientOnly(scopes)).toBe(true);
    expect(todayRedirect(scopes)).toBe("/portal");
  });
});

describe("Sprint 2 wiring invariants (Review Focus #1 & #2)", () => {
  it("logout route clears all tenant, location, sample, and demo cookies", () => {
    const src = readFileSync(path.resolve(__dirname, "../../app/api/auth/logout/route.ts"), "utf8");
    expect(src).toContain("BUSINESS_COOKIE_NAME");
    expect(src).toContain("LOCATION_COOKIE");
    expect(src).toContain("SAMPLE_COOKIE");
    expect(src).toContain("DEMO_VIEW_COOKIE");
  });

  it("LiveUpdates includes businessId in its effect dependency array to reconnect on portal switch", () => {
    const src = readFileSync(path.resolve(__dirname, "../../app/staff/live-updates.tsx"), "utf8");
    expect(src).toContain("businessId");
    expect(src).toContain("[router, businessId]");
  });

  it("proxy.ts contains zero platform wildcard subdomain or gc_c slug logic", () => {
    const src = readFileSync(path.resolve(__dirname, "../../proxy.ts"), "utf8");
    expect(src).not.toContain("PLATFORM_GUEST_SUFFIX");
    expect(src).not.toContain("GUEST_SLUG_COOKIE");
    expect(src).not.toContain("slugHost");
  });
});
