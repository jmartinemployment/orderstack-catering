"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST, listItems, listLocations } from "@/lib/catering-api";
import { addPart, cancelJob, getJob, getJobHistory, moveJobTo, setJobRoom, updateBooking, updateJob } from "@/lib/catering-jobs";
import { fromLocalInput } from "@/lib/local-time";
import { getCustomer, saveCustomerContact } from "@/lib/catering-ledger";
import { parseEvent } from "@/app/staff/event-parse";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f-]{36}$/i;
const TABS = new Set(["overview", "menu", "money", "papers", "history"]);

import type { TabSaveState } from "@/app/staff/save-state";

function back(id: string, tab: string, message: string): never {
  redirect(`/jobs/${id}?tab=${encodeURIComponent(tab)}&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function token(): Promise<string | null> {
  const session = await readSession(await cookies());
  return session?.accessToken ?? null;
}

/** One tab's save (Overview or Menu). A field the tab does not carry is sent as it is saved, so only the tab's fields change. */
export async function saveJobTab(_previous: TabSaveState, form: FormData): Promise<TabSaveState> {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const tab = String(form.get("tab") ?? "overview");
  if (!ID.test(id) || !/^\d+$/.test(versionRaw) || !TABS.has(tab)) return { status: "error", message: "The job version is missing. Reload the job." };
  const accessToken = await token();
  if (!accessToken) return { status: "error", message: "The staff session is missing. Sign in again." };
  const current = await getJob(accessToken, id);
  if (!current.ok) return { status: "error", message: `GeekAPI refused the job (${current.status}): ${current.detail}` };
  const places = await listLocations(accessToken);
  if (!places.ok) return { status: "error", message: `GeekAPI refused the locations (${places.status}): ${places.detail}` };
  const zone = places.value.find((place) => place.id === current.value.locationId)?.timeZone ?? null;
  const hasLines = form.has("lines");
  const items = hasLines ? await listItems(accessToken, current.value.locationId) : null;
  if (items && !items.ok) return { status: "error", message: `GeekAPI refused the menu (${items.status}): ${items.detail}` };
  const parsed = parseEvent(form, items?.ok ? items.value : [], current.value.locationId, zone, hasLines);
  if (!parsed.ok) return { status: "error", message: parsed.detail };

  const saved = await updateJob(accessToken, id, Number(versionRaw), {
    serviceStyle: parsed.value.serviceStyle,
    guestCount: parsed.value.guestCount,
    venue: parsed.value.venue,
    dietaryNotes: parsed.value.dietaryNotes,
    ...(form.has("clientNote") ? { eventNotes: parsed.value.eventNotes } : {}),
    ...(hasLines ? { lines: parsed.value.lines } : {}),
    kitchenReadyAt: parsed.value.kitchenReadyAt,
    driverPickupAt: parsed.value.driverPickupAt,
    deliverByAt: parsed.value.deliverByAt,
    serveEndAt: parsed.value.serveEndAt,
    // The stepper moves the status; a tab save keeps it.
    status: current.value.status,
    // Sprint 8.4: a party room's clash or seats, when this save moves the job or changes its guests.
    overrideReason: String(form.get("overrideReason") ?? "").trim() || null,
  });
  if (!saved.ok && saved.status === 409) {
    const [fresh, history] = await Promise.all([getJob(accessToken, id), getJobHistory(accessToken, id)]);
    const latest = history.ok ? history.value[0] : undefined;
    return {
      status: "conflict",
      version: fresh.ok ? fresh.value.version : Number(versionRaw),
      revision: fresh.ok ? fresh.value.revision : current.value.revision,
      by: latest?.authorName ?? null,
      at: latest?.createdAt ?? null,
      changes: latest?.changes ?? [],
    };
  }
  if (!saved.ok) return { status: "error", message: `GeekAPI refused the save (${saved.status}): ${saved.detail}` };
  back(id, tab, saved.value.revision === current.value.revision ? "Saved." : `Saved as revision ${saved.value.revision}.`);
}

/** The status stepper's one next step (Sprint 3.2). */
export async function moveJobStep(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const status = String(form.get("status") ?? "");
  if (!ID.test(id) || !/^\d+$/.test(versionRaw)) redirect("/jobs?notice=The%20job%20version%20is%20missing.");
  const accessToken = await token();
  if (!accessToken) back(id, "overview", "The staff session is missing. Sign in again.");
  const moved = await moveJobTo(accessToken, id, Number(versionRaw), status);
  if (!moved.ok && moved.status === 409) back(id, "overview", "Someone changed the job first. It now shows the current record; try again.");
  if (!moved.ok) back(id, "overview", `GeekAPI refused the move (${moved.status}): ${moved.detail}`);
  back(id, "overview", `The job is ${status.replaceAll("_", " ")}.`);
}

/** Cancel (More ▾): never without a reason (Sprint 3.2). */
export async function cancelJobAction(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!ID.test(id) || !/^\d+$/.test(versionRaw)) redirect("/jobs?notice=The%20job%20version%20is%20missing.");
  if (!reason) back(id, "overview", "Say why the job is cancelled.");
  const accessToken = await token();
  if (!accessToken) back(id, "overview", "The staff session is missing. Sign in again.");
  const cancelled = await cancelJob(accessToken, id, Number(versionRaw), reason.slice(0, 500));
  if (!cancelled.ok && cancelled.status === 409) back(id, "overview", "Someone changed the job first. It now shows the current record; cancel again if it still should be.");
  if (!cancelled.ok) back(id, "overview", `GeekAPI refused the cancel (${cancelled.status}): ${cancelled.detail}`);
  back(id, "history", `Cancelled as revision ${cancelled.value.revision}.`);
}

/** "Add a part" (Sprint 3.5): named, with its own clocks typed in the location's time. Opens the new part. */
export async function addPartAction(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!ID.test(id)) redirect("/jobs?notice=That%20job%20is%20missing.");
  const name = String(form.get("partName") ?? "").trim();
  const currentName = String(form.get("currentPartName") ?? "").trim() || null;
  if (!name) back(id, "overview", "Name the part, such as Lunch.");
  const accessToken = await token();
  if (!accessToken) back(id, "overview", "The staff session is missing. Sign in again.");
  const current = await getJob(accessToken, id);
  if (!current.ok) back(id, "overview", `GeekAPI refused the job (${current.status}): ${current.detail}`);
  const places = await listLocations(accessToken);
  const zone = places.ok ? places.value.find((p) => p.id === current.value.locationId)?.timeZone ?? null : null;
  if (!zone) back(id, "overview", "Set this location's time zone in Settings first.");
  const clock = (name: string) => fromLocalInput(String(form.get(name) ?? ""), zone);
  const clocks = {
    kitchenReadyAt: clock("kitchenReadyAt"),
    driverPickupAt: clock("driverPickupAt"),
    deliverByAt: clock("deliverByAt"),
    serveEndAt: clock("serveEndAt"),
  };
  if (!clocks.kitchenReadyAt || !clocks.driverPickupAt || !clocks.deliverByAt || !clocks.serveEndAt) back(id, "overview", "The four clocks are required.");
  const added = await addPart(accessToken, id, {
    partName: name.slice(0, 60),
    currentPartName: currentName?.slice(0, 60) ?? null,
    kitchenReadyAt: clocks.kitchenReadyAt,
    driverPickupAt: clocks.driverPickupAt,
    deliverByAt: clocks.deliverByAt,
    serveEndAt: clocks.serveEndAt,
  });
  if (!added.ok) back(id, "overview", `GeekAPI refused the part (${added.status}): ${added.detail}`);
  back(added.value.id, "menu", `${name} is a part of the booking. Add its menu.`);
}

/** Whether the client sees a subtotal per part (Sprint 3.5). */
export async function setPartSubtotals(form: FormData) {
  const id = String(form.get("id") ?? "");
  const bookingId = String(form.get("bookingId") ?? "");
  if (!ID.test(id) || !ID.test(bookingId)) redirect("/jobs?notice=That%20booking%20is%20missing.");
  const accessToken = await token();
  if (!accessToken) back(id, "money", "The staff session is missing. Sign in again.");
  const show = form.get("showPartSubtotals") === "on";
  const saved = await updateBooking(accessToken, bookingId, show);
  if (!saved.ok) back(id, "money", `GeekAPI refused the setting (${saved.status}): ${saved.detail}`);
  back(id, "money", show ? "The client sees a subtotal per part." : "The client sees the booking total only.");
}

/** The on-site contact's phone or email (Overview): Geek-Accounting's contact, so a plain Save with no revision. */
export async function saveJobContact(_previous: TabSaveState, form: FormData): Promise<TabSaveState> {
  const id = String(form.get("id") ?? "");
  const customerId = String(form.get("customerId") ?? "");
  const contactId = String(form.get("contactId") ?? "");
  if (!ID.test(id) || !/^cus_[A-Za-z0-9_-]{1,80}$/.test(customerId) || !/^cont_[A-Za-z0-9_-]{1,80}$/.test(contactId)) {
    return { status: "error", message: "That contact is missing." };
  }
  const accessToken = await token();
  if (!accessToken) return { status: "error", message: "The staff session is missing. Sign in again." };
  const customer = await getCustomer(accessToken, customerId);
  if (!customer.ok) return { status: "error", message: customer.status === 412 ? CONNECT_FIRST : `GeekAPI refused the customer (${customer.status}): ${customer.detail}` };
  const contact = customer.value.contacts.find((c) => c.id === contactId);
  if (!contact) return { status: "error", message: "That contact is no longer on this customer." };
  const text = (name: string) => String(form.get(name) ?? "").trim() || null;
  const saved = await saveCustomerContact(accessToken, customerId, {
    id: contactId,
    name: text("contactName") ?? contact.name,
    email: text("contactEmail"),
    phone: text("contactPhone"),
    isPrimary: contact.isPrimary,
    isBillTo: contact.isBillTo,
    role: contact.role ?? null,
  });
  if (!saved.ok) return { status: "error", message: saved.status === 412 ? CONNECT_FIRST : `GeekAPI refused the contact (${saved.status}): ${saved.detail}` };
  back(id, "overview", "The contact is saved in Geek-Accounting.");
}

/** The room a party-room job holds (Sprint 8.4). A taken, held or too-small room needs the reason GeekAPI keeps with the revision. */
export async function setJobRoomAction(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!ID.test(id) || !/^\d+$/.test(versionRaw)) redirect("/jobs");
  const roomId = String(form.get("roomId") ?? "");
  const reason = String(form.get("overrideReason") ?? "").trim();
  const accessToken = await token();
  if (!accessToken) back(id, "overview", "The staff session is missing. Sign in again.");
  const saved = await setJobRoom(accessToken, id, Number(versionRaw), ID.test(roomId) ? roomId : null, reason || null);
  if (!saved.ok && saved.status === 409) back(id, "overview", "Someone changed this job first. The room was not saved; the job now shows as it is.");
  if (!saved.ok) back(id, "overview", saved.status === 400 ? saved.detail : `GeekAPI refused the room (${saved.status}): ${saved.detail}`);
  back(id, "overview", saved.value.roomName ? `Room saved: ${saved.value.roomName}, revision ${saved.value.revision}.` : `No room. Revision ${saved.value.revision}.`);
}
