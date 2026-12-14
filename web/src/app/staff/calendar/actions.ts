"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listLocations, updateOrdering, type BlockedDay, type OrderingSettings } from "@/lib/catering-api";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function back(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}notice=${encodeURIComponent(message.slice(0, 300))}`);
}

/** The location's ordering as it is now, and a save of its blocked days that names the version read (If-Match). */
async function blockedDays(locationId: string, path: string, change: (days: BlockedDay[]) => BlockedDay[], done: string) {
  const session = await readSession(await cookies());
  if (!session) back(path, "The staff session is missing. Sign in again.");
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) back(path, `GeekAPI refused the locations (${locations.status}): ${locations.detail}`);
  const location = locations.value.find((l) => l.id === locationId);
  if (!location) back(path, "That location does not exist.");
  const settings: OrderingSettings = location.ordering ?? { slotMinutes: 30, leadHours: 24 };
  const saved = await updateOrdering(session.accessToken, location.id, location.version, {
    ...settings,
    blockedDays: change(settings.blockedDays ?? []).sort((a, b) => a.date.localeCompare(b.date)),
  });
  if (!saved.ok && saved.status === 409) back(path, "Someone changed this location's ordering first. Try again.");
  if (!saved.ok) back(path, saved.status === 400 ? saved.detail : `GeekAPI refused the blocked day (${saved.status}): ${saved.detail}`);
  back(path, done);
}

/**
 * "Block this day" (Sprint 8.3): a required reason and "Also close online ordering" (checked by default). Staff are warned on that day
 * and may continue with a reason; with online ordering closed the storefront refuses the date.
 */
export async function blockDayAction(form: FormData) {
  const locationId = String(form.get("locationId") ?? "");
  const date = String(form.get("date") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  const closeOnline = form.get("closeOnline") === "on";
  const retry = `/calendar/block?location=${encodeURIComponent(locationId)}&date=${encodeURIComponent(date)}`;
  if (!ID.test(locationId) || !DAY.test(date)) back("/calendar", "Choose the day to block.");
  if (!reason) back(retry, "Say why the day is blocked.");
  if (reason.length > 80) back(retry, "A reason is at most 80 characters.");
  await blockedDays(
    locationId,
    `/calendar?view=day&date=${date}&location=${locationId}`,
    (days) => [...days.filter((d) => d.date !== date), { date, reason, closeOnline }],
    closeOnline ? `Blocked: ${reason}. The storefront refuses this date; staff are warned.` : `Blocked: ${reason}. Staff are warned; online ordering stays open.`,
  );
}

/** Unblock a day from the calendar's Day view. */
export async function unblockDayAction(form: FormData) {
  const locationId = String(form.get("locationId") ?? "");
  const date = String(form.get("date") ?? "");
  if (!ID.test(locationId) || !DAY.test(date)) back("/calendar", "Choose the day to unblock.");
  await blockedDays(locationId, `/calendar?view=day&date=${date}&location=${locationId}`, (days) => days.filter((d) => d.date !== date), "The day is open again.");
}
