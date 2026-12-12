"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST } from "@/lib/catering-api";
import { linkCustomerContact, removeCustomerContact, saveCustomer, saveCustomerContact, saveCustomerSettings } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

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
  return { id, path: `/accounts/${id}` };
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
