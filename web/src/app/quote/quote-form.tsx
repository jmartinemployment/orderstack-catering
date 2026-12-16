import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { GuestLocationChoice } from "@/app/guest-location";
import { PortalShell } from "@/components/portal/portal-shell";
import { QuoteRequestForm } from "@/app/quote/quote-request-form";
import { guestLocation, publicBusiness } from "@/lib/catering-public";
import { todayIn } from "@/lib/local-time";
import { readSession } from "@/lib/session";

/** /quote (blueprint 1.5): a short request for the signed-in person's caterer. No menu and no clock. */
export async function QuoteForm({ searchParams }: { searchParams: Promise<{ location?: string | string[] }> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  const business = await publicBusiness();
  if (!business.ok && business.status === 404) {
    if (!session) notFound();
    return (
      <PortalShell brand={null} nav={false} account>
        <section className="grid max-w-xl gap-3">
          <h1 className="text-2xl font-semibold">Which caterer?</h1>
          <p>You&apos;re signed in, but not as a client of a caterer yet. Open the link your caterer gave you, or the invitation they emailed, to join them.</p>
        </section>
      </PortalShell>
    );
  }
  if (!business.ok) {
    return <PortalShell brand={null} account={session !== null}><p role="alert">Quote requests are not available right now. Please try again in a moment, or call us.</p></PortalShell>;
  }
  const brand = business.value.brand;
  const locationId = guestLocation(business.value, typeof params.location === "string" ? params.location : null);
  if (!locationId) return <PortalShell brand={brand} account={session !== null}><GuestLocationChoice path="/quote" business={business.value} /></PortalShell>;
  const zone = business.value.locations.find((place) => place.id === locationId)?.timeZone ?? null;
  return (
    <PortalShell brand={brand} account={session !== null}>
      <section className="grid gap-4">
        <h1 className="text-2xl font-semibold">Request a quote</h1>
        <p>Tell us about your event. It takes under a minute.</p>
        <QuoteRequestForm locationId={locationId} today={zone ? todayIn(zone) : new Date().toISOString().slice(0, 10)} />
      </section>
    </PortalShell>
  );
}
