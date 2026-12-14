import { decodeJwt } from "jose";

/**
 * Reading Geek-Cater memberships from GeekOAuth's access token (repeated catering_membership claims, "{businessId}:{scope}").
 * Plain functions with no Next.js imports, so the proxy and server components share them. Reading the token here only decides what the
 * screens show; GeekAPI verifies the token and the scopes on every request.
 */
export type CateringScope = "catering.admin" | "catering.sales" | "catering.kitchen" | "catering.driver" | "catering.client";
const KNOWN = new Set<string>(["catering.admin", "catering.sales", "catering.kitchen", "catering.driver", "catering.client"]);
const STAFF = new Set<string>(["catering.admin", "catering.sales", "catering.kitchen", "catering.driver"]);

/** True when the person holds a staff role (admin, sales, kitchen or driver) in the business. A client role alone is not staff. */
export function isStaff(scopes: Set<CateringScope>): boolean {
  return [...scopes].some((scope) => STAFF.has(scope));
}

/** A client of the business and nothing more: they see the caterer's ordering pages, never the staff screens. */
export function isClientOnly(scopes: Set<CateringScope>): boolean {
  return scopes.has("catering.client") && !isStaff(scopes);
}
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function membershipsFrom(accessToken: string): Map<string, Set<CateringScope>> {
  const map = new Map<string, Set<CateringScope>>();
  let claim: unknown;
  try {
    claim = decodeJwt(accessToken).catering_membership;
  } catch {
    return map;
  }
  const values = Array.isArray(claim) ? claim : typeof claim === "string" ? [claim] : [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const colon = value.indexOf(":");
    const business = value.slice(0, colon).toLowerCase();
    const scope = value.slice(colon + 1);
    if (colon <= 0 || !GUID.test(business) || !KNOWN.has(scope)) continue;
    if (!map.has(business)) map.set(business, new Set());
    map.get(business)!.add(scope as CateringScope);
  }
  return map;
}

/** The picked business when the token still holds it, else the token's only business, else none. */
export function pickBusiness(memberships: Map<string, Set<CateringScope>>, picked: string | undefined): string | null {
  const id = picked?.toLowerCase();
  if (id && memberships.has(id)) return id;
  return memberships.size === 1 ? [...memberships.keys()][0] : null;
}

export function scopesIn(accessToken: string, picked: string | undefined): Set<CateringScope> {
  const memberships = membershipsFrom(accessToken);
  const business = pickBusiness(memberships, picked);
  return (business && memberships.get(business)) || new Set();
}

/**
 * Today is for sales and admins. A driver opening it goes to Drive; a kitchen person goes to Kitchen (kitchen wins when a person holds
 * both); a client goes to Order. Null means stay.
 */
export function todayRedirect(scopes: Set<CateringScope>): "/drive/stops" | "/kitchen" | "/order" | null {
  if (scopes.has("catering.admin") || scopes.has("catering.sales")) return null;
  if (isClientOnly(scopes)) return "/order";
  if (scopes.has("catering.kitchen")) return "/kitchen";
  // Sprint 9.6: a driver starts on their own stops, on a phone.
  if (scopes.has("catering.driver")) return "/drive/stops";
  return null;
}
