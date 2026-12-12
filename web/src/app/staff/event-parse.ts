import "server-only";
import type { CateringItem } from "@/lib/catering-api";
import type { CateringEventWrite } from "@/lib/catering-jobs";
import { fromLocalInput, TIME_ZONE_MISSING } from "@/lib/local-time";

/** The four clocks are typed in the location's own time (1.1); <paramref name="zone"/> is null when the location has none set. */
export function parseEvent(
  form: FormData,
  items: CateringItem[],
  locationId: string,
  zone: string | null,
  requireLines = true,
): { ok: true; value: CateringEventWrite } | { ok: false; detail: string } {
  if (!zone) return { ok: false, detail: TIME_ZONE_MISSING };
  const guestCount = Number(form.get("guestCount"));
  if (!Number.isInteger(guestCount) || guestCount < 1) return { ok: false, detail: "Guest count must be at least 1." };
  const venue = String(form.get("venue") ?? "").trim();
  if (!venue) return { ok: false, detail: "A venue is required." };
  const kitchenReadyAt = fromLocalInput(String(form.get("kitchenReadyAt") ?? ""), zone);
  const driverPickupAt = fromLocalInput(String(form.get("driverPickupAt") ?? ""), zone);
  const deliverByAt = fromLocalInput(String(form.get("deliverByAt") ?? ""), zone);
  const serveEndAt = fromLocalInput(String(form.get("serveEndAt") ?? ""), zone);
  if (!kitchenReadyAt || !driverPickupAt || !deliverByAt || !serveEndAt) {
    return { ok: false, detail: "The four clocks are required." };
  }
  const lines: CateringEventWrite["lines"] = [];
  for (const item of items) {
    if (item.pricingMode === "per_person") {
      if (form.get(`per-${item.id}`) === "on") lines.push({ cateringItemId: item.id, quantity: null });
    } else {
      const raw = String(form.get(`fixed-${item.id}`) ?? "").trim();
      if (!raw) continue;
      if (!/^\d+$/.test(raw) || Number(raw) < 1) return { ok: false, detail: `${item.name} needs a quantity of at least 1.` };
      lines.push({ cateringItemId: item.id, quantity: Number(raw) });
    }
  }
  if (requireLines && lines.length === 0) return { ok: false, detail: "Choose at least one menu item." };
  // A Geek-Accounting customer and contact chosen from the list (P2.3); empty means a new one from the fields below.
  const customerId = String(form.get("customerId") ?? "").trim();
  if (customerId && !/^cus_[A-Za-z0-9_-]{1,80}$/.test(customerId)) return { ok: false, detail: "That customer is not a customer." };
  const contactId = String(form.get("contactId") ?? "").trim();
  if (contactId && !/^cont_[A-Za-z0-9_-]{1,80}$/.test(contactId)) return { ok: false, detail: "That contact is not a contact." };
  const zoneRaw = String(form.get("deliveryZoneId") ?? "").trim();
  if (zoneRaw && !/^[0-9a-f-]{36}$/i.test(zoneRaw)) return { ok: false, detail: "That delivery zone is not a zone." };
  const blank = (name: string) => {
    const value = String(form.get(name) ?? "").trim();
    return value || null;
  };
  return {
    ok: true,
    value: {
      locationId,
      customerId: customerId || null,
      contactId: customerId ? contactId || null : null,
      accountName: blank("accountName"),
      contactName: blank("contactName"),
      contactEmail: blank("contactEmail"),
      contactPhone: blank("contactPhone"),
      source: blank("source"),
      notes: blank("notes"),
      serviceStyle: String(form.get("serviceStyle") ?? ""),
      guestCount,
      venue,
      dietaryNotes: blank("dietaryNotes"),
      kitchenReadyAt,
      driverPickupAt,
      deliverByAt,
      serveEndAt,
      lines,
      deliveryZoneId: zoneRaw || null,
    },
  };
}
