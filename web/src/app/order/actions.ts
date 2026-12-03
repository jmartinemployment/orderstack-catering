"use server";

import { redirect } from "next/navigation";
import { parseEvent } from "@/app/staff/event-parse";
import { placeOrder, publicMenu } from "@/lib/catering-public";

function notice(message: string): never {
  redirect(`/order?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function placeGuestOrder(form: FormData) {
  const menu = await publicMenu();
  if (!menu.ok) notice(`GeekAPI refused the menu (${menu.status}): ${menu.detail}`);
  const locationId = menu.value[0]?.locationId;
  if (!locationId) notice("GeekAPI returned no catering menu.");
  const parsed = parseEvent(form, menu.value, locationId);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await placeOrder(parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the order (${saved.status}): ${saved.detail}`);
  notice("The order is with the kitchen.");
}
