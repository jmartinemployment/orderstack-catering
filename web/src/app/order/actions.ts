"use server";

import { redirect } from "next/navigation";
import { parseEvent } from "@/app/staff/event-parse";
import { placeOrder, publicBusiness, publicMenu, guestLocation } from "@/lib/catering-public";

function notice(message: string): never {
  redirect(`/order?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function placeGuestOrder(form: FormData) {
  const business = await publicBusiness();
  if (!business.ok) notice(`GeekAPI refused the business (${business.status}): ${business.detail}`);
  const chosen = guestLocation(business.value, String(form.get("locationId") ?? ""));
  if (!chosen) notice("Choose a location.");
  const menu = await publicMenu(chosen);
  if (!menu.ok) notice(`GeekAPI refused the menu (${menu.status}): ${menu.detail}`);
  const zone = business.value.locations.find((place) => place.id === chosen)?.timeZone ?? null;
  const parsed = parseEvent(form, menu.value, chosen, zone);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await placeOrder(parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the order (${saved.status}): ${saved.detail}`);
  notice("The order is with the kitchen.");
}
