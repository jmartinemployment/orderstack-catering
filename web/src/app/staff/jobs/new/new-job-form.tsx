import { cookies } from "next/headers";
import { LocationChoice } from "@/app/staff/location-choice";
import { EventFields } from "@/app/staff/event-form";
import { createPhoneJob } from "@/app/staff/jobs/actions";
import { clockRulesFor, formatTaxPercent, getMenuLists, listItems, listLocations, listZones, chooseLocation } from "@/lib/catering-api";
import type { CateringLine } from "@/lib/catering-jobs";
import { todayIn } from "@/lib/local-time";
import { addDays } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { sampleOn } from "@/lib/sample-mode";
import { ConnectBooksLink, StaffNotice } from "@/app/staff/connect-books-notice";
import { customersConnected, listCustomers } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import { preferredLocationId } from "@/lib/location-preference";

/** A demo default clock: <paramref name="offset"/> days after the location's today, at <paramref name="clock"/> local time. */
function demoClock(zone: string, offset: number, clock: string): string {
  return `${addDays(todayIn(zone), offset)}T${clock}`;
}

export async function NewJobForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[]; location?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  // Every order is for a customer in the business's Geek-Accounting workspace (P2.3).
  // The allergen list a dietary need can be tagged with (Sprint 2.5).
  const menuLists = await getMenuLists(session.accessToken);
  const connected = await customersConnected(session.accessToken);
  if (!connected.ok) return <p role="alert">GeekAPI refused the customer check ({connected.status}): {connected.detail}</p>;
  if (!connected.value) return <p role="status"><ConnectBooksLink /></p>;
  const customers = await listCustomers(session.accessToken);
  if (!customers.ok) return <p role="alert">GeekAPI refused the customers ({customers.status}): {customers.detail}</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">GeekAPI returned no catering location.</p>;
  const location = chooseLocation(locations.value, await preferredLocationId(typeof params.location === "string" ? params.location : null));
  if (!location) return <LocationChoice path="/jobs/new" locations={locations.value} />;
  if (!location.timeZone) return <TimeZoneNotice names={[location.name]} />;
  const items = await listItems(session.accessToken, location.id);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  const zones = await listZones(session.accessToken, location.id);
  const demo = await sampleOn();
  const zoneId = zones.ok ? zones.value[0]?.id : undefined;
  const selected: CateringLine[] | undefined = demo
    ? items.value.filter((item) => item.name === "Ceviche Clásico - Fish" || item.name === "Causa - Chicken").map((item, index) => ({
        id: `draft-${index}`,
        cateringItemId: item.id,
        name: item.name,
        pricingMode: item.pricingMode,
        servings: item.servings,
        quantity: 1,
        unitPriceCents: item.unitPriceCents,
      }))
    : undefined;
  return (
    <form action={createPhoneJob} className="grid gap-3">
      <input type="hidden" name="locationId" value={location.id} />
      <StaffNotice notice={notice} />
      <p className="text-sm">{location.taxRatePpm == null ? "No tax rate is set for this location." : `Location tax ${formatTaxPercent(location.taxRatePpm)}%.`}</p>
      {!zones.ok ? <p role="alert">GeekAPI refused the zones ({zones.status}): {zones.detail}</p> : null}
      <EventFields
        allergens={menuLists.ok ? menuLists.value.allergens : undefined}
        taxRatePpm={location.taxRatePpm}
        items={items.value}
        zones={zones.ok ? zones.value : []}
        clockRules={clockRulesFor(location, zones.ok ? zones.value : [])}
        selected={selected}
        customers={customers.value}
        defaultCustomerId={demo ? customers.value[0]?.id : undefined}
        defaults={demo ? {
          accountName: "Westchester Dental Group",
          contactName: "Host stand",
          contactEmail: "office@westchester-dental.example",
          contactPhone: "305-555-0148",
          guestCount: 12,
          serviceStyle: "drop_off",
          venue: "West Kitchen, Westchester",
          dietaryNotes: "No raw onion.",
          deliveryZoneId: zoneId,
          kitchenReadyAt: demoClock(location.timeZone, 1, "11:30"),
          driverPickupAt: demoClock(location.timeZone, 1, "11:45"),
          deliverByAt: demoClock(location.timeZone, 1, "12:00"),
          serveEndAt: demoClock(location.timeZone, 1, "13:30"),
        } : undefined}
      />
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Create job</button>
    </form>
  );
}
