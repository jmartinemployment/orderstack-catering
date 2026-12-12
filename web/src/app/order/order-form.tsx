import { notFound } from "next/navigation";
import { GuestLocationChoice } from "@/app/guest-location";
import { EventFields } from "@/app/staff/event-form";
import { placeGuestOrder } from "@/app/order/actions";
import { guestLocation, publicBusiness, publicMenu, publicZones } from "@/lib/catering-public";

export async function OrderForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[]; location?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const business = await publicBusiness();
  if (!business.ok && business.status === 404) notFound();
  if (!business.ok) return <p role="alert">The business could not be loaded ({business.status}).</p>;
  const locationId = guestLocation(business.value, typeof params.location === "string" ? params.location : null);
  if (!locationId) return <GuestLocationChoice path="/order" business={business.value} />;
  const menu = await publicMenu(locationId);
  if (!menu.ok) return <p role="alert">GeekAPI refused the menu ({menu.status}): {menu.detail}</p>;
  const zones = await publicZones(locationId);
  return (
    <form action={placeGuestOrder} className="grid gap-3">
      <input type="hidden" name="locationId" value={locationId} />
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {!zones.ok ? <p role="alert">GeekAPI refused the zones ({zones.status}): {zones.detail}</p> : null}
      <EventFields items={menu.value} zones={zones.ok ? zones.value : []} />
      <button type="submit" className="btn btn-primary">Place order</button>
    </form>
  );
}
