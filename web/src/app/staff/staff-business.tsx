import Link from "next/link";
import { cookies } from "next/headers";
import { Building2, Users } from "lucide-react";
import { PortalSelect } from "@/app/staff/portal-select";
import { activeBusiness, activeScopes } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import { listMyBusinesses } from "@/lib/catering-businesses";
import { isSuperUser } from "@/lib/memberships";
import { readSession } from "@/lib/session";

export async function StaffBusiness() {
  const session = await readSession(await cookies());
  if (!session) return null;
  if (session.demo) {
    return (
      <div className="flex flex-col gap-1 rounded-[4px] border border-white/15 bg-[#132340] px-3 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#C83803]">Demonstration Portal</span>
        <p className="text-sm font-bold text-white">Brickell Table Catering</p>
      </div>
    );
  }

  const mine = await listMyBusinesses(session.accessToken);
  if (!mine.ok) {
    return (
      <p role="alert" className="text-sm text-white/80">
        Portal list is unavailable right now.
      </p>
    );
  }

  const superUser = isSuperUser(session.accessToken, session.user.roles);
  if (mine.value.length === 0) {
    return (
      <div className="flex flex-col gap-2 text-sm text-white/80">
        <p>No portal assigned yet.</p>
        {superUser ? (
          <Link href="/admin/portals" className="inline-flex items-center gap-1.5 font-semibold text-[#C83803] hover:underline">
            <Building2 className="h-4 w-4" aria-hidden />
            Manage portals
          </Link>
        ) : null}
      </div>
    );
  }

  const active = await activeBusiness(session.accessToken);
  const activeEntry = mine.value.find((b) => b.id.toLowerCase() === active) ?? mine.value[0];
  const scopes = await activeScopes(session.accessToken);
  const people =
    active && scopes.has("catering.admin") ? (
      <a
        href={`${oauthConfig.issuer.replace(/\/$/, "")}/Business/${active}/Members?businessName=${encodeURIComponent(activeEntry?.name ?? "")}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 no-underline hover:text-white hover:underline"
      >
        <Users className="h-3.5 w-3.5" aria-hidden />
        Staff access
      </a>
    ) : null;

  return (
    <div className="flex flex-col gap-2.5">
      {mine.value.length === 1 ? (
        <div className="rounded-[4px] border border-white/15 bg-[#132340] px-3 py-2">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-white/60">Active Portal</span>
          <p className="truncate text-sm font-bold text-white">{mine.value[0].name}</p>
        </div>
      ) : (
        <PortalSelect businesses={mine.value.map((b) => ({ id: b.id, name: b.name }))} active={active} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {people}
        {superUser ? (
          <Link href="/admin/portals" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C83803] no-underline hover:underline">
            <Building2 className="h-3.5 w-3.5" aria-hidden />
            All portals
          </Link>
        ) : null}
      </div>
    </div>
  );
}
