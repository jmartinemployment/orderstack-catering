import Link from "next/link";
import { notFound } from "next/navigation";
import { GuestLocationChoice } from "@/app/guest-location";
import { GuestOrderForm } from "@/app/order/guest-order-form";
import { guestLocation, publicBusiness, publicMenu, publicZones } from "@/lib/catering-public";
import { todayIn } from "@/lib/local-time";

/** /order (blueprint 1.4): the guest's own form, for the business that owns this host. Nothing here names a staff field or a system. */
export async function OrderForm({ searchParams }: { searchParams: Promise<{ location?: string | string[] }> }) {
  const params = await searchParams;
  const business = await publicBusiness();
  if (!business.ok && business.status === 404) notFound();
  if (!business.ok) return <p role="alert">Ordering is not available right now. Please try again in a moment, or call us.</p>;
  if (business.value.orderingOpen === false) {
    return (
      <p role="status">
        Online ordering isn&apos;t open yet. Call us or <Link href="/quote" className="underline">request a quote</Link>.
      </p>
    );
  }
  const locationId = guestLocation(business.value, typeof params.location === "string" ? params.location : null);
  if (!locationId) return <GuestLocationChoice path="/order" business={business.value} />;
  const zone = business.value.locations.find((place) => place.id === locationId)?.timeZone ?? null;
  const [menu, zones] = await Promise.all([publicMenu(locationId), publicZones(locationId)]);
  if (!menu.ok) return <p role="alert">The menu is not available right now. Please try again in a moment, or call us.</p>;
  return (
    <GuestOrderForm
      locationId={locationId}
      items={menu.value.map(({ id, name, pricingMode, servings, unitPriceCents }) => ({ id, name, pricingMode, servings, unitPriceCents }))}
      zones={zones.ok ? zones.value.map(({ id, name, minimumSubtotalCents, feeCents, postalCodes }) => ({ id, name, minimumSubtotalCents, feeCents, postalCodes })) : []}
      today={zone ? todayIn(zone) : new Date().toISOString().slice(0, 10)}
    />
  );
}
