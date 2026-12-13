"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { markNotificationsRead } from "@/lib/catering-frame";
import { LOCATION_COOKIE } from "@/lib/location-preference";
import { readSession } from "@/lib/session";

/** Opens a notification: marks it read for this person, then shows its quote (Sprint 6), its job, or Today. */
export async function openNotification(form: FormData) {
  const id = String(form.get("id") ?? "");
  const jobId = String(form.get("jobId") ?? "");
  const quoteId = String(form.get("quoteId") ?? "");
  const session = await readSession(await cookies());
  if (session && /^[0-9a-f-]{36}$/i.test(id)) await markNotificationsRead(session.accessToken, id);
  const guid = /^[0-9a-f-]{36}$/i;
  redirect(guid.test(quoteId) ? `/quotes/${quoteId}` : guid.test(jobId) ? `/jobs/${jobId}` : "/");
}

export async function readAllNotifications(form: FormData) {
  const back = String(form.get("back") ?? "/");
  const session = await readSession(await cookies());
  if (session) await markNotificationsRead(session.accessToken, null);
  redirect(back.startsWith("/") && !back.startsWith("//") ? back : "/");
}

/** The location switcher: the chosen location, and with it the display time zone, for every staff page. */
export async function chooseFrameLocation(form: FormData) {
  const id = String(form.get("location") ?? "");
  const back = String(form.get("back") ?? "/");
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    (await cookies()).set(LOCATION_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  redirect(back.startsWith("/") && !back.startsWith("//") ? back : "/");
}
