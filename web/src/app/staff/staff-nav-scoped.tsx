import { cookies } from "next/headers";
import { StaffNav } from "@/app/staff/staff-nav";
import { activeScopes, type CateringScope } from "@/lib/active-business";
import { isSuperUser } from "@/lib/memberships";
import { readSession } from "@/lib/session";

const OPENS: Record<string, CateringScope[]> = {
  "/dashboard": ["catering.sales"],
  "/calendar": ["catering.sales", "catering.kitchen"],
  "/jobs": ["catering.sales", "catering.kitchen"],
  "/quotes": ["catering.sales"],
  "/accounts": ["catering.sales"],
  "/clients": ["catering.sales"],
  "/kitchen": ["catering.kitchen"],
  "/drive": ["catering.driver"],
  "/suppliers": ["catering.kitchen"],
  "/purchasing": ["catering.kitchen"],
  "/menu": ["catering.sales", "catering.kitchen"],
  "/portal-studio": [],
  "/reports": ["catering.sales"],
  "/settings": [],
};

export async function StaffNavScoped() {
  const session = await readSession(await cookies());
  const scopes = session ? await activeScopes(session.accessToken) : new Set<CateringScope>();
  const admin = scopes.has("catering.admin");
  const superUser = session ? isSuperUser(session.accessToken, session.user.roles) : false;
  const allowed = Object.entries(OPENS)
    .filter(([, needs]) => admin || needs.some((scope) => scopes.has(scope)))
    .map(([href]) => href);
  if (superUser) allowed.push("/admin/portals");
  return <StaffNav allowed={allowed} />;
}
