import { Suspense } from "react";
import { cookies } from "next/headers";
import { LocationSwitcher, NewMenu, NotificationsMenu } from "@/app/staff/frame-controls";
import { SearchBox } from "@/app/staff/search-box";
import { listLocations } from "@/lib/catering-api";
import { getNotifications } from "@/lib/catering-frame";
import { preferredLocationId } from "@/lib/location-preference";
import { readSession } from "@/lib/session";

async function Bell() {
  const session = await readSession(await cookies());
  if (!session) return null;
  const feed = await getNotifications(session.accessToken);
  return feed.ok ? <NotificationsMenu unread={feed.value.unread} items={feed.value.items} /> : null;
}

/**
 * The staff frame (Sprint 2.1): search, New, notifications and, for a business with several locations, the location switcher. The
 * frame renders at once; the bell and the location list stream in, and the bell's count follows the live stream (LiveUpdates).
 */
export async function StaffTopBar() {
  const session = await readSession(await cookies());
  if (!session) return null;
  const locations = await listLocations(session.accessToken);
  const list = locations.ok ? locations.value : [];
  const preferred = await preferredLocationId();
  const current = list.find((l) => l.id === preferred) ?? (list.length === 1 ? list[0] : null);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-black/10 px-4 py-3 lg:px-10">
      <SearchBox timeZone={current?.timeZone ?? list[0]?.timeZone ?? null} />
      <div className="ml-auto flex items-center gap-2">
        <NewMenu />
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
