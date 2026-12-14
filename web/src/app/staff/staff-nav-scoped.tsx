import { cookies } from "next/headers";
import { StaffNav } from "@/app/staff/staff-nav";
import { activeScopes, type CateringScope } from "@/lib/active-business";
import { readSession } from "@/lib/session";

/**
 * Which staff screens each scope opens (Jeff, 2026-12-11). Driver: Drive only. Kitchen: Kitchen, and Jobs, Calendar, and Menu to read.
 * Sales: Today, Calendar, Jobs, Quotes, Accounts, and Menu to read. Admin: everything, including editing the Menu and Settings.
 * GeekAPI enforces the same; hiding a link is only the nav.
 */
const OPENS: Record<string, CateringScope[]> = {
  "/dashboard": ["catering.sales"],
  "/calendar": ["catering.sales", "catering.kitchen"],
  "/jobs": ["catering.sales", "catering.kitchen"],
  "/quotes": ["catering.sales"],
  "/accounts": ["catering.sales"],
  "/clients": ["catering.sales"],
  "/kitchen": ["catering.kitchen"],
  "/drive": ["catering.driver"],
  "/menu": ["catering.sales", "catering.kitchen"],
  "/reports": ["catering.sales"],
  "/settings": [],
};

export async function StaffNavScoped() {
  const session = await readSession(await cookies());
  const scopes = session ? await activeScopes(session.accessToken) : new Set<CateringScope>();
  const admin = scopes.has("catering.admin");
  const allowed = Object.entries(OPENS)
    .filter(([, needs]) => admin || needs.some((scope) => scopes.has(scope)))
    .map(([href]) => href);
  return <StaffNav allowed={allowed} />;
}
