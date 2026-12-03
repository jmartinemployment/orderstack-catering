import { cookies } from "next/headers";
import { addZone, removeZone, saveLocation } from "@/app/staff/settings/actions";
import { dollars, formatTaxPercent, listLocations, listZones } from "@/lib/catering-api";
import { readSession } from "@/lib/session";

export async function SettingsFacts({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) {
    return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  }
  if (locations.value.length === 0) return <p role="alert">Catering has no location.</p>;
  const zones = await Promise.all(locations.value.map((location) => listZones(session.accessToken, location.id)));
  return (
    <div className="flex flex-col gap-8">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {locations.value.map((location, index) => {
        const zoneList = zones[index];
        return (
          <section key={location.id} className="flex flex-col gap-4 rounded border border-black/10 px-3 py-3 dark:border-white/15">
            <h2 className="text-lg font-semibold">{location.name}</h2>
            <form action={saveLocation} className="grid gap-3">
              <input type="hidden" name="id" value={location.id} />
              <input type="hidden" name="version" value={location.version} />
              <label className="grid gap-1 text-sm">
                Tax rate, percent
                <input name="taxPercent" defaultValue={formatTaxPercent(location.taxRatePpm)} inputMode="decimal" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
              </label>
              <label className="grid gap-1 text-sm">
                Daily guest cap
                <input name="dailyGuestCap" defaultValue={location.dailyGuestCap ?? ""} inputMode="numeric" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
              </label>
              <p className="text-sm text-zinc-500">Leave either field empty. An empty tax rate is not a rate, and an empty cap is not a cap.</p>
              <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Save location</button>
            </form>
            <div className="flex flex-col gap-3">
              <h3 className="font-medium">Delivery zones</h3>
              {!zoneList.ok ? <p role="alert">GeekAPI refused the zones ({zoneList.status}): {zoneList.detail}</p> : null}
              {zoneList.ok && zoneList.value.length === 0 ? <p className="text-sm">No delivery zones are stored.</p> : null}
              {zoneList.ok ? (
                <ul className="flex flex-col gap-2">
                  {zoneList.value.map((zone) => (
                    <li key={zone.id} className="flex items-center justify-between gap-3 text-sm">
                      <span>{zone.name} · minimum ${dollars(zone.minimumSubtotalCents)} · fee ${dollars(zone.feeCents)}</span>
                      <form action={removeZone}>
                        <input type="hidden" name="id" value={zone.id} />
                        <button type="submit" className="underline">Remove</button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : null}
              <form action={addZone} className="grid gap-3 sm:grid-cols-3">
                <input type="hidden" name="locationId" value={location.id} />
                <label className="grid gap-1 text-sm">
                  Name
                  <input name="name" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <label className="grid gap-1 text-sm">
                  Minimum
                  <input name="minimum" inputMode="decimal" defaultValue="0" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <label className="grid gap-1 text-sm">
                  Fee
                  <input name="fee" inputMode="decimal" defaultValue="0" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Add zone</button>
              </form>
            </div>
          </section>
        );
      })}
    </div>
  );
}
