import { Suspense } from "react";
import { cookies } from "next/headers";
import { StaffPage } from "@/app/staff/staff-page";
import { provisionPortalAction } from "@/app/staff/admin/portals/actions";
import { listAllPortals } from "@/lib/catering-portal";
import { isSuperUser } from "@/lib/memberships";
import { readSession } from "@/lib/session";
import { friendlyError } from "@/lib/user-errors";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminPortalsContent({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());

  if (!session || !isSuperUser(session.accessToken, session.user.roles)) {
    return (
      <Alert tone="error">
        Platform SuperUser access is required to manage SaaS catering portals.
      </Alert>
    );
  }

  const portals = await listAllPortals(session.accessToken);

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Alert tone="info">{notice}</Alert> : null}

      <Card className="p-6">
        <h2 className="font-[var(--font-sora)] text-xl font-bold">Provision New SaaS Portal</h2>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Runs the scripted DNN portal pipeline: creates the tenant, primary kitchen location, starter white-label pages,
          starter food supplier templates, and invites the initial Portal Admin.
        </p>
        <form action={provisionPortalAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Caterer business name
            <input name="name" required maxLength={120} placeholder="XYZ Catering Co." className="h-10 rounded border border-[var(--line)] px-3" />
          </label>
          <label className="grid gap-1 text-sm">
            Internal portal slug
            <input name="slug" required pattern="^[a-z0-9][a-z0-9-]{1,40}$" placeholder="xyz-catering" className="h-10 rounded border border-[var(--line)] px-3 font-mono text-sm" />
          </label>
          <label className="grid gap-1 text-sm">
            Primary kitchen location
            <input name="locationName" required defaultValue="Main Kitchen" maxLength={120} className="h-10 rounded border border-[var(--line)] px-3" />
          </label>
          <label className="grid gap-1 text-sm">
            Time zone (IANA)
            <input name="timeZone" required defaultValue="America/New_York" className="h-10 rounded border border-[var(--line)] px-3 font-mono text-sm" />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Initial Portal Admin email (optional — sends GeekOAuth Admin invite)
            <input name="ownerEmail" type="email" placeholder="owner@xyzcatering.com" className="h-10 rounded border border-[var(--line)] px-3" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary">Provision portal</button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-[var(--font-sora)] text-xl font-bold">Active Portals</h2>
        {!portals.ok ? (
          <Alert tone="error" className="mt-4">{friendlyError(portals.status, "load portals", portals.detail)}</Alert>
        ) : portals.value.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--ink-soft)]">No portals have been provisioned yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {portals.value.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="font-mono text-xs text-[var(--ink-soft)]">{p.slug} · {p.id}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function AdminPortalsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Host Portal Management"
      lede="SuperUser console for provisioning and auditing SaaS catering portals."
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <AdminPortalsContent searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
