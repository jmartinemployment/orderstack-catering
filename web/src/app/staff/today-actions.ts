"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { moveJobTo } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

function today(message: string): never {
  redirect(`/dashboard?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

/**
 * Confirm from Today's action row (Sprint 3.7). It stays on Today: the row goes away when the page re-renders, and every other open
 * Today drops it when GeekAPI publishes the change.
 */
export async function confirmFromToday(form: FormData) {
  const id = String(form.get("jobId") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const client = String(form.get("client") ?? "The job").slice(0, 120);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) today("That job is missing. Reload Today.");
  const session = await readSession(await cookies());
  if (!session) today("The staff session is missing. Sign in again.");
  const moved = await moveJobTo(session.accessToken, id, Number(versionRaw), "confirmed");
  if (!moved.ok && moved.status === 409) today("Someone changed that job first. Today now shows it as it is.");
  if (!moved.ok) today(`GeekAPI refused the confirm (${moved.status}): ${moved.detail}`);
  today(`${client} is confirmed.`);
}
