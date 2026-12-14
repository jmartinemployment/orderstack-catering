"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkPrep, issueLabels, moveJob } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

function back(date: string, message: string): never {
  redirect(`/kitchen?date=${encodeURIComponent(date)}&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function token(date: string): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) back(date, "The staff session is missing. Sign in again.");
  return session.accessToken;
}

function day(form: FormData): string {
  const date = String(form.get("date") ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ""; // no date: the board opens on the location's today
}

export async function startProduction(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  const version = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(version)) back(date, "The job version is missing. Reload the kitchen.");
  const accessToken = await token(date);
  const moved = await moveJob(accessToken, id, Number(version), "in_production");
  if (!moved.ok && moved.status === 409) back(date, "That job changed. Reload the kitchen.");
  if (!moved.ok) back(date, `GeekAPI refused the move (${moved.status}): ${moved.detail}`);
  back(date, "The job is in production. The revision did not change.");
}

export async function releaseToDriver(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  const version = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(version)) back(date, "The job version is missing. Reload the kitchen.");
  const accessToken = await token(date);
  const moved = await moveJob(accessToken, id, Number(version), "out_for_delivery");
  if (!moved.ok && moved.status === 409) back(date, "That job changed. Reload the kitchen.");
  if (!moved.ok) back(date, `GeekAPI refused the move (${moved.status}): ${moved.detail}`);
  back(date, "The job is out for delivery. The revision did not change.");
}

export async function printLabels(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) back(date, "The job is missing. Reload the kitchen.");
  const accessToken = await token(date);
  const issued = await issueLabels(accessToken, id);
  if (!issued.ok) back(date, `GeekAPI refused the labels (${issued.status}): ${issued.detail}`);
  redirect(`/api/catering/documents/${issued.value.id}`);
}

/** Sprint 9.2: tick or untick one prep task, back to the same view. Other tablets see it over the live stream. */
export async function togglePrep(form: FormData) {
  const raw = String(form.get("back") ?? "/kitchen");
  const path = raw.startsWith("/kitchen") ? raw : "/kitchen";
  const id = String(form.get("id") ?? "");
  const key = String(form.get("key") ?? "");
  const notice = (message: string) => `${path}${path.includes("?") ? "&" : "?"}notice=${encodeURIComponent(message.slice(0, 300))}`;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !key) redirect(notice("That prep task is missing. Reload the kitchen."));
  const session = await readSession(await cookies());
  if (!session) redirect(notice("The staff session is missing. Sign in again."));
  const saved = await checkPrep(session.accessToken, id, key, form.get("done") === "1");
  if (!saved.ok) redirect(notice(saved.status === 400 ? saved.detail : `GeekAPI refused the check (${saved.status}): ${saved.detail}`));
  redirect(path);
}
