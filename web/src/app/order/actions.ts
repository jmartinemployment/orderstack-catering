"use server";

import { guestLocation, placeOrder, publicBusiness, publicMenu, type GuestOrderWrite } from "@/lib/catering-public";
import { fromLocalInput } from "@/lib/local-time";

export interface GuestOrderState {
  error: string | null;
  /** The refusal offers a link to /quote. */
  quoteLink?: boolean;
  placed?: boolean;
}

const NOT_OPEN = "Online ordering isn't open yet. Call us or request a quote.";
const TRY_AGAIN = "We couldn't place the order just now. Your cart is saved; try again in a moment, or call us.";

function refuse(error: string): GuestOrderState {
  return { error, quoteLink: /quote/i.test(error) };
}

/**
 * Places a guest order (blueprint 1.4). The guest's date and time are read in the location's own zone and sent as deliver-by; GeekAPI
 * finds the zone from the ZIP and sets the other clocks. Every refusal is a plain sentence and the form keeps what the guest chose.
 */
export async function placeGuestOrder(_previous: GuestOrderState, form: FormData): Promise<GuestOrderState> {
  const business = await publicBusiness();
  if (!business.ok) return refuse(TRY_AGAIN);
  const locationId = guestLocation(business.value, String(form.get("locationId") ?? ""));
  if (!locationId) return refuse("Choose a location.");
  const zone = business.value.locations.find((place) => place.id === locationId)?.timeZone ?? null;
  if (!zone) return refuse(NOT_OPEN);
  const menu = await publicMenu(locationId);
  if (!menu.ok) return refuse(TRY_AGAIN);

  const deliverByAt = fromLocalInput(`${String(form.get("date") ?? "")}T${String(form.get("time") ?? "")}`, zone);
  if (!deliverByAt) return refuse("Pick a date and time.");
  if (new Date(deliverByAt).getTime() <= Date.now()) return refuse("That time has already passed. Pick a later time.");
  const guestCount = Number(form.get("guestCount"));
  if (!Number.isInteger(guestCount) || guestCount < 1) return refuse("Tell us how many guests.");

  const lines: GuestOrderWrite["lines"] = [];
  for (const item of menu.value) {
    if (item.pricingMode === "per_person") {
      if (form.get(`per-${item.id}`) === "on") lines.push({ cateringItemId: item.id, quantity: null });
      continue;
    }
    const raw = String(form.get(`fixed-${item.id}`) ?? "").trim();
    if (!raw || raw === "0") continue;
    if (!/^\d+$/.test(raw)) return refuse(`Enter how many ${item.name} as a whole number.`);
    lines.push({ cateringItemId: item.id, quantity: Number(raw) });
  }

  const text = (name: string) => String(form.get(name) ?? "").trim() || null;
  const delivery = form.get("fulfillment") !== "pickup";
  const saved = await placeOrder({
    locationId,
    delivery,
    address: delivery ? text("address") : null,
    postalCode: delivery ? text("postalCode") : null,
    deliverByAt,
    guestCount,
    lines,
    contactName: text("contactName"),
    contactEmail: text("contactEmail"),
    contactPhone: text("contactPhone"),
    dietaryNotes: null,
  });
  // A 503 that starts "The order is saved" means the order is in and only its kitchen PDF waits; the guest is done either way.
  // 412: the business cannot take online orders yet (it has not connected its books, P2.3); the guest is offered /quote instead.
  if (!saved.ok && saved.status === 412) return refuse(NOT_OPEN);
  if (!saved.ok && !saved.detail.startsWith("The order is saved")) return saved.status === 400 ? refuse(saved.detail) : refuse(TRY_AGAIN);
  return { error: null, placed: true };
}
