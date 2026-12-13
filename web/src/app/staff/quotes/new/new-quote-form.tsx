import { cookies } from "next/headers";
import { LocationChoice } from "@/app/staff/location-choice";
import { EventFields } from "@/app/staff/event-form";
import { createDraftQuote } from "@/app/staff/quotes/actions";
import { getMenuLists, listItems, listLocations, chooseLocation } from "@/lib/catering-api";
import type { CateringLine } from "@/lib/catering-jobs";
import { todayIn } from "@/lib/local-time";
import { addDays } from "@/app/staff/staff-format";
import { getQuoteLists } from "@/lib/catering-jobs";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";
import { preferredLocationId } from "@/lib/location-preference";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { customersConnected, listCustomers } from "@/lib/catering-ledger";

/** A demo default clock: <paramref name="offset"/> days after the location's today, at <paramref name="clock"/> local time. */
function demoClock(zone: string, offset: number, clock: string): string {
  return `${addDays(todayIn(zone), offset)}T${clock}`;
}

export async function NewQuoteForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[]; location?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  // A quote for someone new is a lead and needs no Geek-Accounting; choosing an existing customer does (P2.3).
  // The allergen list a dietary need can be tagged with (Sprint 2.5).
  const menuLists = await getMenuLists(session.accessToken);
  // Sprint 7.1: where leads come from, chosen from Settings › Lists.
  const quoteLists = await getQuoteLists(session.accessToken);
  const connected = await customersConnected(session.accessToken);
  const customers = connected.ok && connected.value ? await listCustomers(session.accessToken) : null;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">GeekAPI returned no catering location.</p>;
  const location = chooseLocation(locations.value, await preferredLocationId(typeof params.location === "string" ? params.location : null));
  if (!location) return <LocationChoice path="/quotes/new" locations={locations.value} />;
  if (!location.timeZone) return <TimeZoneNotice names={[location.name]} />;
  const items = await listItems(session.accessToken, location.id);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  const demo = await sampleOn();
  const selected: CateringLine[] | undefined = demo
    ? items.value.filter((item) => item.name === "Pollo Saltado" || item.name === "Papa a la Huancaina").map((item, index) => ({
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
    <form action={createDraftQuote} className="grid gap-3">
      <input type="hidden" name="locationId" value={location.id} />
      <StaffNotice notice={notice} />
      {customers ? null : (
        <p className="text-sm">This quote stays a lead. Sending or confirming it needs Geek-Accounting, where it becomes a customer.</p>
      )}
      <EventFields
        allergens={menuLists.ok ? menuLists.value.allergens : undefined}
        items={items.value}
        includeContactSource
        sources={quoteLists.ok ? quoteLists.value.leadSources : undefined}
        selected={selected}
        customers={customers?.ok ? customers.value : null}
        defaults={demo ? {
          accountName: "Bird Road Realty",
          contactName: "Dispatch",
          contactEmail: "events@birdroad-realty.example",
          contactPhone: "305-555-0194",
          source: "Phone",
          notes: "12 guests. Prices are the menu prices.",
          guestCount: 12,
          serviceStyle: "drop_off",
          venue: "West Kitchen, Westchester",
          dietaryNotes: "Gluten-free starch.",
          kitchenReadyAt: demoClock(location.timeZone, 6, "17:00"),
          driverPickupAt: demoClock(location.timeZone, 6, "17:15"),
          deliverByAt: demoClock(location.timeZone, 6, "17:30"),
          serveEndAt: demoClock(location.timeZone, 6, "19:00"),
        } : undefined}
      />
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Save draft</button>
    </form>
  );
}
