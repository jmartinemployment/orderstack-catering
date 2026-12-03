"use server";

import { redirect } from "next/navigation";
import { parseEvent } from "@/app/staff/event-parse";
import { publicMenu, requestQuote } from "@/lib/catering-public";

function notice(message: string): never {
  redirect(`/quote?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function requestGuestQuote(form: FormData) {
  const menu = await publicMenu();
  if (!menu.ok) notice(`GeekAPI refused the menu (${menu.status}): ${menu.detail}`);
  const locationId = menu.value[0]?.locationId;
  if (!locationId) notice("GeekAPI returned no catering menu.");
  const parsed = parseEvent(form, menu.value, locationId);
  if (!parsed.ok) notice(parsed.detail);
  if (!parsed.value.contactName) notice("A contact name is required.");
  const saved = await requestQuote(parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the quote (${saved.status}): ${saved.detail}`);
  notice("The quote is with the staff. It is not a job.");
}
