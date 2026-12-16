import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { ExternalLink } from "lucide-react";
import { LocationSwitcher, NewMenu, NotificationsMenu } from "@/app/staff/frame-controls";
import { SearchBox } from "@/app/staff/search-box";
import { activeScopes } from "@/lib/active-business";
import { listLocations } from "@/lib/catering-api";
import { getNotifications } from "@/lib/catering-frame";
import { preferredLocationId } from "@/lib/location-preference";
import { readSession } from "@/lib/session";

async function Bell() {
  const session = await readSession(await cookies());
  if (!session || session.demo) return null;
  const feed = await getNotifications(session.accessToken);
  return feed.ok ? <NotificationsMenu unread={feed.value.unread} items={feed.value.items} /> : null;
}

/** Role-scoped operational topbar: hides SearchBox and + New from Driver/Kitchen roles that cannot create bookings. */
export async function StaffTopBar() {
  const session = await readSession(await cookies());
  if (!session) return null;
  const scopes = await activeScopes(session.accessToken);
  const canBook = scopes.has("catering.admin") || scopes.has("catering.sales");
  const isAdmin = scopes.has("catering.admin");

  const locations = session.demo ? { ok: true as const, value: [] } : await listLocations(session.accessToken);
  const list = locations.ok ? locations.value : [];
  const preferred = await preferredLocationId();
  const current = list.find((l) => l.id === preferred) ?? (list.length === 1 ? list[0] : null);

  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-[var(--line)] bg-[var(--surface)] px-4 lg:px-8">
      {canBook ? <SearchBox timeZone={current?.timeZone ?? list[0]?.timeZone ?? null} /> : <div className="flex-1" />}
      <div className="ml-auto flex items-center gap-2">
        {isAdmin ? (
          <Link
            href="/portal?preview=1"
            className="hidden h-9 items-center gap-1.5 rounded-[4px] border border-[var(--line)] bg-[var(--surface-alt)] px-3 text-xs font-semibold text-[var(--ink)] no-underline hover:bg-[var(--surface-hover)] md:inline-flex"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            Preview Client Portal
          </Link>
        ) : null}
        {canBook ? <NewMenu /> : null}
        <Suspense fallback={null}>
          <Bell />
        </Suspense>
        {list.length > 1 ? (
          <Suspense fallback={null}>
            <LocationSwitcher locations={list.map((l) => ({ id: l.id, name: l.name }))} current={current?.id ?? null} />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
}
