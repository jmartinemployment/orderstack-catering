"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptStorefrontOrder, declineStorefrontOrder, logQuoteActivity, moveJobTo, setTaskDone } from "@/lib/catering-jobs";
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

/** Sprint 5.7: accept a storefront order from its Today row; the guest is emailed the confirmation. */
export async function acceptFromToday(form: FormData) {
  const id = String(form.get("jobId") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const client = String(form.get("client") ?? "The order").slice(0, 120);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) today("That order is missing. Reload Today.");
  const session = await readSession(await cookies());
  if (!session) today("The staff session is missing. Sign in again.");
  const accepted = await acceptStorefrontOrder(session.accessToken, id, Number(versionRaw));
  if (!accepted.ok && accepted.status === 409) today("Someone changed that order first. Today now shows it as it is.");
  if (!accepted.ok) today(`GeekAPI refused the accept (${accepted.status}): ${accepted.detail}`);
  today(`${client}'s order is accepted, and the guest is emailed.`);
}

/** Sprint 5.7: decline a storefront order with a reason; the guest is emailed it and any payment is refunded. */
export async function declineFromToday(form: FormData) {
  const id = String(form.get("jobId") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const client = String(form.get("client") ?? "The order").slice(0, 120);
  const reason = String(form.get("reason") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) today("That order is missing. Reload Today.");
  if (!reason) today("Say why the order is declined; the guest is told.");
  const session = await readSession(await cookies());
  if (!session) today("The staff session is missing. Sign in again.");
  const declined = await declineStorefrontOrder(session.accessToken, id, Number(versionRaw), reason.slice(0, 500));
  if (!declined.ok && declined.status === 409) today("Someone changed that order first. Today now shows it as it is.");
  if (!declined.ok) today(declined.status === 502 ? declined.detail : `GeekAPI refused the decline (${declined.status}): ${declined.detail}`);
  today(`${client}'s order is declined. The guest is emailed the reason, and any payment is refunded.`);
}

/** Sprint 7.7: [Follow up] on a quote's Today row logs the follow-up, which moves its date forward, so the row leaves Today. */
export async function followUpFromToday(form: FormData) {
  const id = String(form.get("quoteId") ?? "");
  const client = String(form.get("client") ?? "The quote").slice(0, 120);
  if (!/^[0-9a-f-]{36}$/i.test(id)) today("That quote is missing. Reload Today.");
  const session = await readSession(await cookies());
  if (!session) today("The staff session is missing. Sign in again.");
  const logged = await logQuoteActivity(session.accessToken, id, "follow_up", null, session.user.name ?? session.user.email ?? null);
  if (!logged.ok) today(`GeekAPI refused the follow-up (${logged.status}): ${logged.detail}`);
  const next = logged.value.pipeline?.followUpOn;
  today(next ? `Followed up with ${client}. The next follow-up is ${next}.` : `Followed up with ${client}.`);
}

/** Sprint 7.5: tick one of My tasks done from Today. */
export async function taskDoneFromToday(form: FormData) {
  const id = String(form.get("taskId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) today("That task is missing. Reload Today.");
  const session = await readSession(await cookies());
  if (!session) today("The staff session is missing. Sign in again.");
  const done = await setTaskDone(session.accessToken, id, true);
  if (!done.ok) today(`GeekAPI refused the task (${done.status}): ${done.detail}`);
  today(`Done: ${done.value.title}.`);
}
