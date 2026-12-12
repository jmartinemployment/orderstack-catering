"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST, listItems, listLocations, chooseLocation } from "@/lib/catering-api";
import { createJob } from "@/lib/catering-jobs";
import { parseEvent } from "@/app/staff/event-parse";
import { readSession } from "@/lib/session";

function notice(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}notice=${encodeURIComponent(message.slice(0, 300))}`);
}

/** Where a refused phone order goes back to: the same customer and reorder (Sprint 2.6). Only /jobs/new paths. */
function backOf(form: FormData): string {
  const back = String(form.get("back") ?? "");
  return /^\/jobs\/new(\?[A-Za-z0-9_=&%.-]*)?$/.test(back) ? back : "/jobs/new";
}

async function token(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("/jobs", "The staff session is missing. Sign in again.");
  return session.accessToken;
}

export async function createPhoneJob(form: FormData) {
  const back = backOf(form);
  const accessToken = await token();
  const locations = await listLocations(accessToken);
  if (!locations.ok) notice(back, `GeekAPI refused the locations (${locations.status}): ${locations.detail}`);
  const location = chooseLocation(locations.value, String(form.get("locationId") ?? ""));
  if (!location) notice(back, "Choose the location this is for.");
  const items = await listItems(accessToken, location.id);
  if (!items.ok) notice(back, `GeekAPI refused the menu (${items.status}): ${items.detail}`);
  const parsed = parseEvent(form, items.value, location.id, location.timeZone);
  if (!parsed.ok) notice(back, parsed.detail);
  const saved = await createJob(accessToken, parsed.value);
  if (!saved.ok) notice(back, saved.status === 412 ? CONNECT_FIRST : `GeekAPI refused the job (${saved.status}): ${saved.detail}`);
  redirect(`/jobs/${saved.value.id}`);
}
