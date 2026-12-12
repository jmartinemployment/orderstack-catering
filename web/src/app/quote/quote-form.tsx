import { notFound } from "next/navigation";
import { GuestLocationChoice } from "@/app/guest-location";
import { QuoteRequestForm } from "@/app/quote/quote-request-form";
import { guestLocation, publicBusiness } from "@/lib/catering-public";
import { todayIn } from "@/lib/local-time";

/** /quote (blueprint 1.5): a short request for the business that owns this host. No menu and no clock. */
export async function QuoteForm({ searchParams }: { searchParams: Promise<{ location?: string | string[] }> }) {
  const params = await searchParams;
  const business = await publicBusiness();
  if (!business.ok && business.status === 404) notFound();
  if (!business.ok) return <p role="alert">Quote requests are not available right now. Please try again in a moment, or call us.</p>;
  const locationId = guestLocation(business.value, typeof params.location === "string" ? params.location : null);
  if (!locationId) return <GuestLocationChoice path="/quote" business={business.value} />;
  const zone = business.value.locations.find((place) => place.id === locationId)?.timeZone ?? null;
  return <QuoteRequestForm locationId={locationId} today={zone ? todayIn(zone) : new Date().toISOString().slice(0, 10)} />;
}
