import "server-only";
import type { CateringItem } from "@/lib/catering-api";
import type { CateringEventWrite, DietaryNeed, EventNotes } from "@/lib/catering-jobs";
import { fromLocalInput, TIME_ZONE_MISSING } from "@/lib/local-time";

const STATUSES = new Set(["included", "optional", "internal"]);

/** The line editor's "lines" field (Sprint 2.4): JSON, checked against the location's items. */
function parseLines(form: FormData, items: CateringItem[]): { ok: true; value: CateringEventWrite["lines"] } | { ok: false; detail: string } {
  const raw = String(form.get("lines") ?? "").trim();
  if (!raw) return { ok: true, value: [] };
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return { ok: false, detail: "The menu lines could not be read. Reload and try again." };
  }
  if (!Array.isArray(input) || input.length > 200) return { ok: false, detail: "The menu lines could not be read. Reload and try again." };
  const byId = new Map(items.map((item) => [item.id, item]));
  const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);
  const lines: CateringEventWrite["lines"] = [];
  for (const entry of input as Record<string, unknown>[]) {
    const item = byId.get(String(entry?.cateringItemId ?? ""));
    if (!item) return { ok: false, detail: "A menu item is not on this location's menu." };
    const quantity = entry.quantity;
    if (quantity !== null && (!Number.isInteger(quantity) || (quantity as number) < 1)) return { ok: false, detail: `${item.name} needs a quantity of at least 1.` };
    if (quantity === null && item.pricingMode === "fixed") return { ok: false, detail: `${item.name} needs a quantity of at least 1.` };
    const price = entry.unitPriceCents;
    if (price != null && (!Number.isInteger(price) || (price as number) < 0)) return { ok: false, detail: `${item.name} has a price that is not a price.` };
    const status = String(entry.status ?? "included");
    if (!STATUSES.has(status)) return { ok: false, detail: "A line is included, optional or internal." };
    lines.push({
      cateringItemId: item.id,
      quantity: quantity as number | null,
      unitPriceCents: (price as number | null | undefined) ?? null,
      status: status as CateringEventWrite["lines"][number]["status"],
      section: text(entry.section, 80),
      clientNote: text(entry.clientNote, 500),
      kitchenNote: text(entry.kitchenNote, 500),
    });
  }
  return { ok: true, value: lines };
}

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
  const parsedLines = parseLines(form, items);
  if (!parsedLines.ok) return parsedLines;
  const lines = parsedLines.value;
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
      eventNotes: parseNotes(form),
      overrideReason: blank("overrideReason")?.slice(0, 500) ?? null,
    },
  };
}

/** Notes by destination (Sprint 2.5). GeekAPI checks lengths and allergens again. */
function parseNotes(form: FormData): EventNotes {
  const note = (name: string) => String(form.get(name) ?? "").trim().slice(0, 2000) || null;
  let needs: DietaryNeed[] = [];
  try {
    const raw = JSON.parse(String(form.get("dietaryNeeds") ?? "[]")) as unknown;
    if (Array.isArray(raw)) {
      needs = raw.slice(0, 100).flatMap((entry: Record<string, unknown>) => {
        const need = typeof entry?.need === "string" ? entry.need.trim().slice(0, 200) : "";
        const guests = Number(entry?.guests);
        if (!need || !Number.isInteger(guests) || guests < 1) return [];
        const allergen = typeof entry.allergen === "string" && /^[a-z_]{2,30}$/.test(entry.allergen) ? entry.allergen : null;
        return [{ guests, need, allergen }];
      });
    }
  } catch {
    needs = [];
  }
  return { client: note("clientNote"), driver: note("driverNote"), internal: note("internalNote"), dietaryNeeds: needs };
}
