import "server-only";
import { cookies } from "next/headers";
import { membershipsFrom, pickBusiness, type CateringScope } from "@/lib/memberships";

/**
 * The business a staff request acts for (P1.2). GeekAPI verifies it against the access token's catering_membership claims on every
 * request; this cookie only says which one the person picked. With a single business the header may be left off and GeekAPI uses it.
 */
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
export const BUSINESS_COOKIE = BUSINESS_COOKIE_NAME;
export const BUSINESS_HEADER = "X-Catering-Business";

/** The demo caterer made by 0148_geek_catering_tenancy.sql. Sample data is served only while it is the active business. */
export const DEMO_BUSINESS_ID = "c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

export type { CateringScope } from "@/lib/memberships";
export { membershipsFrom } from "@/lib/memberships";

/** The picked business when the token still holds it, else the token's only business, else none. */
export async function activeBusiness(accessToken: string): Promise<string | null> {
  return pickBusiness(membershipsFrom(accessToken), (await cookies()).get(BUSINESS_COOKIE)?.value);
}

/** The scopes the person holds in the active business. catering.admin is everything. */
export async function activeScopes(accessToken: string): Promise<Set<CateringScope>> {
  const business = await activeBusiness(accessToken);
  return (business && membershipsFrom(accessToken).get(business)) || new Set();
}

/** Spread into every staff GeekAPI request. */
export async function businessHeader(accessToken: string): Promise<Record<string, string>> {
  const business = await activeBusiness(accessToken);
  return business ? { [BUSINESS_HEADER]: business } : {};
}

export function businessCookieOptions(secure: boolean) {
  return { httpOnly: true as const, secure, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };
}
