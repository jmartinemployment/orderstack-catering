"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { assignDriver, orderStops, voidProof } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

function back(date: string, message: string): never {
  redirect(`/drive?date=${encodeURIComponent(date)}&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

function day(form: FormData): string {
  const date = String(form.get("date") ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ""; // no date: the board opens on the location's today
}

export async function voidDelivery(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) back(date, "The proof is missing. Reload the route.");
  if (reason.length === 0) back(date, "A void reason is required.");
  const session = await readSession(await cookies());
  if (!session) back(date, "The staff session is missing. Sign in again.");
  const saved = await voidProof(session.accessToken, id, reason);
  if (!saved.ok) back(date, `GeekAPI refused the void (${saved.status}): ${saved.detail}`);
  back(date, "The proof is voided. The row is still stored.");
}

/** Sprint 9.5: a delivery's driver (a person of the business) and vehicle. */
export async function assignDriverAction(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) back(date, "The job is missing. Reload Drive.");
  const driverId = String(form.get("driverId") ?? "").trim() || null;
  const vehicle = String(form.get("vehicle") ?? "").trim() || null;
  const session = await readSession(await cookies());
  if (!session) back(date, "The staff session is missing. Sign in again.");
  const saved = await assignDriver(session.accessToken, id, driverId, vehicle);
  if (!saved.ok) back(date, saved.status === 400 ? saved.detail : `GeekAPI refused the driver (${saved.status}): ${saved.detail}`);
  back(date, saved.value.driverName ? `${saved.value.driverName} drives this stop${saved.value.vehicle ? ` in ${saved.value.vehicle}` : ""}.` : "The stop has no driver.");
}

/** Sprint 9.5: move a stop up or down; the driver's phone follows the new order at once. */
export async function moveStopAction(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  const ids = String(form.get("order") ?? "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const from = ids.indexOf(id);
  const to = from + (form.get("direction") === "up" ? -1 : 1);
  if (from < 0 || to < 0 || to >= ids.length) back(date, "That stop cannot move further.");
  [ids[from], ids[to]] = [ids[to], ids[from]];
  const session = await readSession(await cookies());
  if (!session) back(date, "The staff session is missing. Sign in again.");
  const saved = await orderStops(session.accessToken, ids);
  if (!saved.ok) back(date, `GeekAPI refused the order (${saved.status}): ${saved.detail}`);
  redirect(`/drive?date=${encodeURIComponent(date)}`);
}
