"use server";

import { redirect } from "next/navigation";
import { parseEvent } from "@/app/staff/event-parse";
import { publicBusiness, publicMenu, guestLocation, requestQuote } from "@/lib/catering-public";

function notice(message: string): never {
  redirect(`/quote?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function requestGuestQuote(form: FormData) {
  const business = await publicBusiness();
  if (!business.ok) notice(`GeekAPI refused the business (${business.status}): ${business.detail}`);
  const chosen = guestLocation(business.value, String(form.get("locationId") ?? ""));
  if (!chosen) notice("Choose a location.");
  const menu = await publicMenu(chosen);
  if (!menu.ok) notice(`GeekAPI refused the menu (${menu.status}): ${menu.detail}`);
  const zone = business.value.locations.find((place) => place.id === chosen)?.timeZone ?? null;
  const parsed = parseEvent(form, menu.value, chosen, zone);
  if (!parsed.ok) notice(parsed.detail);
  if (!parsed.value.contactName) notice("A contact name is required.");
  const saved = await requestQuote(parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the quote (${saved.status}): ${saved.detail}`);
  notice("The quote is with the staff. It is not a job.");
}
