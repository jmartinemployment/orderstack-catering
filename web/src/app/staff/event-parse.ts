import "server-only";
import type { CateringItem } from "@/lib/catering-api";
import { utcStamp, type CateringEventWrite } from "@/lib/catering-jobs";

export function parseEvent(form: FormData, items: CateringItem[], locationId: string, requireLines = true): { ok: true; value: CateringEventWrite } | { ok: false; detail: string } {
  const guestCount = Number(form.get("guestCount"));
  if (!Number.isInteger(guestCount) || guestCount < 1) return { ok: false, detail: "Guest count must be at least 1." };
  const venue = String(form.get("venue") ?? "").trim();
  if (!venue) return { ok: false, detail: "A venue is required." };
  const kitchenReadyAt = utcStamp(String(form.get("kitchenReadyAt") ?? ""));
  const driverPickupAt = utcStamp(String(form.get("driverPickupAt") ?? ""));
  const deliverByAt = utcStamp(String(form.get("deliverByAt") ?? ""));
  const serveEndAt = utcStamp(String(form.get("serveEndAt") ?? ""));
  if (!kitchenReadyAt || !driverPickupAt || !deliverByAt || !serveEndAt) {
    return { ok: false, detail: "The four clocks are required, as UTC." };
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
