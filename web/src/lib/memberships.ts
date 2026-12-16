import { decodeJwt } from "jose";

/**
 * Reading Geek-Cater memberships and platform roles from GeekOAuth's access token.
 * Plain functions with no Next.js imports, so proxy.ts and server components share them.
 * Reading the token here only guides UI routing; GeekAPI cryptographically verifies the token and scopes on every request.
 */
export type CateringScope = "catering.admin" | "catering.sales" | "catering.kitchen" | "catering.driver" | "catering.client" | "catering.demo";
const KNOWN = new Set<string>(["catering.admin", "catering.sales", "catering.kitchen", "catering.driver", "catering.client", "catering.demo"]);
const STAFF = new Set<string>(["catering.admin", "catering.sales", "catering.kitchen", "catering.driver"]);

/** True when the person holds a staff role (admin, sales, kitchen or driver) in the business. */
export function isStaff(scopes: Set<CateringScope>): boolean {
  return [...scopes].some((scope) => STAFF.has(scope));
}

/** A client of the business and nothing more: they see the caterer's white-label portal, never staff screens. */
export function isClientOnly(scopes: Set<CateringScope>): boolean {
  return scopes.has("catering.client") && !isStaff(scopes);
}

/** True when the signed-in caller holds GeekOAuth's platform superuser or admin role. */
export function isSuperUser(accessToken: string, userRoles?: readonly string[]): boolean {
  const fromSession = (userRoles ?? []).some((r) => r.toLowerCase() === "superuser" || r.toLowerCase() === "admin");
  if (fromSession) return true;
  try {
    const claim = decodeJwt(accessToken).role;
    const roles = Array.isArray(claim) ? claim : typeof claim === "string" ? [claim] : [];
    return roles.some((r) => typeof r === "string" && (r.toLowerCase() === "superuser" || r.toLowerCase() === "admin"));
  } catch {
    return false;
  }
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

/** The picked business when the token still holds it (or caller is SuperUser), else the token's first business, else none. */
export function pickBusiness(memberships: Map<string, Set<CateringScope>>, picked: string | undefined, superUser = false): string | null {
  const id = picked?.toLowerCase();
  if (id && (memberships.has(id) || (superUser && GUID.test(id)))) return id;
  return memberships.size >= 1 ? [...memberships.keys()][0] : null;
}

export function scopesIn(accessToken: string, picked: string | undefined, superUser = false): Set<CateringScope> {
  if (superUser) return new Set<CateringScope>(["catering.admin", "catering.sales", "catering.kitchen", "catering.driver"]);
  const memberships = membershipsFrom(accessToken);
  const business = pickBusiness(memberships, picked);
  return (business && memberships.get(business)) || new Set();
}

/**
 * Today is for sales, admins, and SuperUsers. A driver opening it goes to Drive; a kitchen person goes to Kitchen;
 * a client goes to the White-Label Portal home (/portal). Null means stay.
 */
export function todayRedirect(scopes: Set<CateringScope>): "/drive/stops" | "/kitchen" | "/portal" | null {
  if (scopes.has("catering.admin") || scopes.has("catering.sales")) return null;
  if (isClientOnly(scopes)) return "/portal";
  if (scopes.has("catering.kitchen")) return "/kitchen";
  if (scopes.has("catering.driver")) return "/drive/stops";
  return null;
}
