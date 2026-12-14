"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { approveClient, declineClient, inviteClient, removeClient, withdrawInvite } from "@/lib/catering-clients";
import { readSession } from "@/lib/session";

const CUSTOMER_ID = /^cus_[A-Za-z0-9_-]{1,80}$/;
const CONTACT_ID = /^cont_[A-Za-z0-9_-]{1,80}$/;
const INVITE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function notice(message: string): never {
  redirect(`/clients?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

function text(form: FormData, name: string): string {
  return String(form.get(name) ?? "").trim();
}

async function token(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("The staff session is missing. Sign in again.");
  return session.accessToken;
}

function userOf(form: FormData): string {
  const id = text(form, "userId");
  if (!id || id.length > 200) notice("That person is missing.");
  return id;
}

/** Approve as the chosen account, or (none chosen) as a new account made from what the person entered. */
export async function approveAction(form: FormData) {
  const userId = userOf(form);
  const customerId = text(form, "customerId");
  if (customerId && !CUSTOMER_ID.test(customerId)) notice("Choose an account from the list.");
  const result = await approveClient(await token(), userId, customerId || null, null);
  notice(result.ok ? `${result.value.name} is now a client${result.value.customerName ? ` of ${result.value.customerName}` : ""}. We emailed them.` : result.detail);
}

export async function declineAction(form: FormData) {
  const result = await declineClient(await token(), userOf(form));
  notice(result.ok ? `${result.value.name}'s request was declined.` : result.detail);
}

export async function removeAction(form: FormData) {
  const result = await removeClient(await token(), userOf(form));
  notice(result.ok ? `${result.value.name} can no longer sign in as a client. It takes effect within minutes.` : result.detail);
}

export async function inviteAction(form: FormData) {
  const customerId = text(form, "customerId");
  if (!CUSTOMER_ID.test(customerId)) notice("Choose the account they sign in to.");
  const contactId = text(form, "contactId");
  const email = text(form, "email");
  const name = text(form, "name");
  if (!email.includes("@")) notice("Enter the email address to invite.");
  if (!name) notice("Enter the person's name.");
  const result = await inviteClient(await token(), { customerId, contactId: CONTACT_ID.test(contactId) ? contactId : null, email, name });
  notice(result.ok ? `Invitation sent to ${result.value.email}.` : result.detail);
}

export async function withdrawAction(form: FormData) {
  const id = text(form, "inviteId");
  if (!INVITE_ID.test(id)) notice("That invitation is missing.");
  const result = await withdrawInvite(await token(), id);
  notice(result.ok ? "The invitation was withdrawn." : result.detail);
}
