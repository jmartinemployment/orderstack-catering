"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST } from "@/lib/catering-api";
import { linkCustomerContact, removeCustomerContact, saveCustomer, saveCustomerContact, saveCustomerSettings } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import { reorderJob, saveStandingOrder } from "@/lib/catering-jobs";
import { fromLocalInput } from "@/lib/local-time";

/** A Geek-Accounting customer id (cus_...). Customers live there (P2.3); catering never makes up an id. */
const CUSTOMER_ID = /^cus_[A-Za-z0-9_-]{1,80}$/;
const CONTACT_ID = /^cont_[A-Za-z0-9_-]{1,80}$/;

function notice(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}notice=${encodeURIComponent(message.slice(0, 300))}`);
}

function refused(path: string, what: string, status: number, detail: string): never {
  notice(path, status === 412 ? CONNECT_FIRST : `GeekAPI refused ${what} (${status}): ${detail}`);
}

function text(form: FormData, name: string): string | null {
  return String(form.get(name) ?? "").trim() || null;
}

async function accessToken(path: string): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice(path, "The staff session is missing. Sign in again.");
  return session.accessToken;
}

function customerPath(form: FormData): { id: string; path: string } {
  const id = String(form.get("id") ?? "");
  if (!CUSTOMER_ID.test(id)) redirect("/accounts?notice=That%20customer%20is%20missing.");
  // Sprint 10.2: back to the tab the form was on.
  const tab = String(form.get("tab") ?? "");
  return { id, path: /^(orders|contacts|standing|billing)$/.test(tab) ? `/accounts/${id}?tab=${tab}` : `/accounts/${id}` };
}

/** A new customer, created in the business's Geek-Accounting workspace. */
export async function createCustomer(form: FormData) {
  const name = text(form, "name");
  if (!name) notice("/accounts", "Enter the customer's name.");
  const token = await accessToken("/accounts");
  const saved = await saveCustomer(token, null, { name, email: text(form, "email"), phone: text(form, "phone") });
  if (!saved.ok) refused("/accounts", "the customer", saved.status, saved.detail);
  notice(`/accounts/${saved.value.id}`, `${saved.value.name} is a customer in Geek-Accounting.`);
}

/** Name, email and phone: Geek-Accounting's, so the change is sent there. */
export async function saveCustomerDetails(form: FormData) {
  const { id, path } = customerPath(form);
  const name = text(form, "name");
  if (!name) notice(path, "Enter the customer's name.");
  const token = await accessToken(path);
  const saved = await saveCustomer(token, id, { name, email: text(form, "email"), phone: text(form, "phone") });
  if (!saved.ok) refused(path, "the customer", saved.status, saved.detail);
  notice(path, "Saved in Geek-Accounting.");
}

/** What catering alone keeps about the customer. */
export async function saveSettings(form: FormData) {
  const { id, path } = customerPath(form);
  const expires = text(form, "taxCertificateExpiresOn");
  if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) notice(path, "The certificate expiry is not a date.");
  const token = await accessToken(path);
  const saved = await saveCustomerSettings(token, id, {
    taxExempt: form.get("taxExempt") === "on",
    taxCertificate: text(form, "taxCertificate"),
    taxCertificateExpiresOn: expires,
    poRequired: form.get("poRequired") === "on",
    costCenterRequired: form.get("costCenterRequired") === "on",
    payLater: form.get("payLater") === "on",
    defaultDeliveryNotes: text(form, "defaultDeliveryNotes"),
  });
  if (!saved.ok) refused(path, "the settings", saved.status, saved.detail);
  notice(path, "The customer's catering settings are saved. A job revision was not changed.");
}

/** Adds a contact (no contactId) or changes one, in Geek-Accounting. */
export async function saveContact(form: FormData) {
  const { id, path } = customerPath(form);
  const contactId = text(form, "contactId");
  if (contactId && !CONTACT_ID.test(contactId)) notice(path, "That contact is missing.");
  const name = text(form, "name");
  if (!name) notice(path, "Enter the contact's name.");
  const token = await accessToken(path);
  const saved = await saveCustomerContact(token, id, {
    id: contactId,
    name,
    email: text(form, "email"),
    phone: text(form, "phone"),
    isPrimary: form.get("isPrimary") === "on",
    isBillTo: form.get("isBillTo") === "on",
    // "" clears the role; the field is always on the form.
    role: String(form.get("role") ?? "").trim(),
  });
  if (!saved.ok) refused(path, "the contact", saved.status, saved.detail);
  notice(path, contactId ? "The contact is saved in Geek-Accounting." : `${name} is added in Geek-Accounting.`);
}

/** Adds a contact another customer has (Sprint 2.2): the same person, a role here. */
export async function linkContact(form: FormData) {
  const { id, path } = customerPath(form);
  const contactId = text(form, "contactId");
  if (!contactId || !CONTACT_ID.test(contactId)) notice(path, "Choose the contact to add.");
  const token = await accessToken(path);
  const linked = await linkCustomerContact(token, id, contactId, text(form, "role"));
  if (!linked.ok) refused(path, "the contact", linked.status, linked.detail);
  notice(path, "The contact is on this customer too, in Geek-Accounting.");
}

/** Removes the contact from this customer only. */
export async function removeContact(form: FormData) {
  const { id, path } = customerPath(form);
  const contactId = text(form, "contactId");
  if (!contactId || !CONTACT_ID.test(contactId)) notice(path, "That contact is missing.");
  const token = await accessToken(path);
  const removed = await removeCustomerContact(token, id, contactId);
  if (!removed.ok) refused(path, "the contact", removed.status, removed.detail);
  notice(path, "The contact is no longer on this customer. Other customers keep them.");
}

const JOB_ID = /^[0-9a-f-]{36}$/i;

/** Reorder (Sprint 10.2): the job copied to the new deliver-by as a new job at revision 1. The new job opens. */
export async function reorderAction(form: FormData) {
  const { id } = customerPath(form);
  const path = `/accounts/${id}?tab=orders`;
  const jobId = String(form.get("jobId") ?? "");
  const zone = String(form.get("zone") ?? "");
  if (!JOB_ID.test(jobId)) notice(path, "That order is missing.");
  const deliverByAt = zone ? fromLocalInput(String(form.get("deliverBy") ?? ""), zone) : null;
  if (!deliverByAt) notice(path, "Choose the new deliver-by.");
  const token = await accessToken(path);
  const saved = await reorderJob(token, jobId, deliverByAt, text(form, "overrideReason"));
  if (!saved.ok) notice(path, saved.status === 400 ? saved.detail : `GeekAPI refused the reorder (${saved.status}): ${saved.detail}`);
  redirect(`/jobs/${saved.value.id}?notice=${encodeURIComponent("Reordered as a new job at revision 1. The earlier job is unchanged.")}`);
}

/** A standing order made from an order, or its schedule changed or paused (Sprint 10.3). */
export async function standingOrderAction(form: FormData) {
  const { id } = customerPath(form);
  const path = `/accounts/${id}?tab=standing`;
  const standingId = String(form.get("standingId") ?? "");
  const fromJobId = String(form.get("fromJobId") ?? "");
  const weekdays = form.getAll("weekdays").map(String);
  if (weekdays.length === 0) notice(path, "Choose the weekdays the order repeats on.");
  const token = await accessToken(path);
  const saved = await saveStandingOrder(token, JOB_ID.test(standingId) ? standingId : null, {
    fromJobId: JOB_ID.test(fromJobId) ? fromJobId : null,
    name: text(form, "name") ?? "",
    weekdays,
    localTime: String(form.get("localTime") ?? "").slice(0, 5),
    generateDaysAhead: Number(form.get("generateDaysAhead")),
    startsOn: String(form.get("startsOn") ?? ""),
    endsOn: text(form, "endsOn"),
    active: form.get("active") === "on",
  });
  if (!saved.ok) notice(path, saved.status === 400 ? saved.detail : `GeekAPI refused the standing order (${saved.status}): ${saved.detail}`);
  notice(path, saved.value.nextOn
    ? `${saved.value.name}: the next job, for ${saved.value.nextOn}, is made ${saved.value.generateDaysAhead} days ahead.`
    : `${saved.value.name} is paused; nothing is scheduled.`);
}
