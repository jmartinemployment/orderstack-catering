"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST, listItems, listLocations, chooseLocation } from "@/lib/catering-api";
import { createJob, getJob, updateJob } from "@/lib/catering-jobs";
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

export async function saveJob(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) notice("/jobs", "The job version is missing. Reload it.");
  const accessToken = await token();
  const current = await getJob(accessToken, id);
  if (!current.ok) notice(`/jobs/${id}`, `GeekAPI refused the job (${current.status}): ${current.detail}`);
  const places = await listLocations(accessToken);
  if (!places.ok) notice(`/jobs/${id}`, `GeekAPI refused the locations (${places.status}): ${places.detail}`);
  const zone = places.value.find((place) => place.id === current.value.locationId)?.timeZone ?? null;
  const parsed = parseEvent(form, [], current.value.locationId, zone, false);
  if (!parsed.ok) notice(`/jobs/${id}`, parsed.detail);
  const status = String(form.get("status") ?? "");
  const saved = await updateJob(accessToken, id, Number(versionRaw), {
    serviceStyle: parsed.value.serviceStyle,
    guestCount: parsed.value.guestCount,
    venue: parsed.value.venue,
    dietaryNotes: parsed.value.dietaryNotes,
    eventNotes: parsed.value.eventNotes,
    kitchenReadyAt: parsed.value.kitchenReadyAt,
    driverPickupAt: parsed.value.driverPickupAt,
    deliverByAt: parsed.value.deliverByAt,
    serveEndAt: parsed.value.serveEndAt,
    status,
  });
  if (!saved.ok && saved.status === 409) notice(`/jobs/${id}`, "That save was refused because the job changed. The form now shows the current row.");
  if (!saved.ok) notice(`/jobs/${id}`, `GeekAPI refused the save (${saved.status}): ${saved.detail}`);
  notice(`/jobs/${id}`, `Saved revision ${saved.value.revision}.`);
}
