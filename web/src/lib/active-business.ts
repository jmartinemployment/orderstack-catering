import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { listMyBusinesses } from "@/lib/catering-businesses";
import { isSuperUser, membershipsFrom, pickBusiness, scopesIn, type CateringScope } from "@/lib/memberships";
import { readSession } from "@/lib/session";

/**
 * The business a staff or client request acts for. GeekAPI verifies it against the access token's
 * catering_membership claims (or platform SuperUser role) on every request.
 */
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
export const BUSINESS_COOKIE = BUSINESS_COOKIE_NAME;
export const BUSINESS_HEADER = "X-Catering-Business";

/** The demo caterer made by 0148_geek_catering_tenancy.sql. Sample data is served only while it is the active business. */
export const DEMO_BUSINESS_ID = "c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

export type { CateringScope } from "@/lib/memberships";
export { membershipsFrom } from "@/lib/memberships";

const defaultSuperUserPortal = cache(async (accessToken: string): Promise<string | null> => {
  const mine = await listMyBusinesses(accessToken);
  if (!mine.ok || mine.value.length === 0) return null;
  // Prefer a real (non-demo) portal when available, otherwise fall back to the first portal.
  const real = mine.value.find((b) => b.id.toLowerCase() !== DEMO_BUSINESS_ID);
  return (real ?? mine.value[0]).id.toLowerCase();
});

/** The picked business when the token still holds it (or SuperUser / Demo), else the first available portal, else none. */
export async function activeBusiness(accessToken: string): Promise<string | null> {
  const jar = await cookies();
  const session = await readSession(jar);
  if (session?.demo) return DEMO_BUSINESS_ID;
  const superUser = isSuperUser(accessToken, session?.user.roles);
  const picked = pickBusiness(membershipsFrom(accessToken), jar.get(BUSINESS_COOKIE)?.value, superUser);
  if (picked) return picked;
  if (superUser) return defaultSuperUserPortal(accessToken);
  return null;
}

/** The scopes the person holds in the active business. catering.admin and SuperUser hold full staff scopes. */
export async function activeScopes(accessToken: string): Promise<Set<CateringScope>> {
  const jar = await cookies();
  const session = await readSession(jar);
  if (session?.demo) return new Set<CateringScope>(["catering.admin", "catering.sales", "catering.kitchen", "catering.driver", "catering.demo"]);
  const superUser = isSuperUser(accessToken, session?.user.roles);
  return scopesIn(accessToken, jar.get(BUSINESS_COOKIE)?.value, superUser);
}

/** Spread into every staff GeekAPI request. */
export async function businessHeader(accessToken: string): Promise<Record<string, string>> {
  const business = await activeBusiness(accessToken);
  return business ? { [BUSINESS_HEADER]: business } : {};
}

export function businessCookieOptions(secure: boolean) {
  return { httpOnly: true as const, secure, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };
}
