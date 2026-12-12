"use server";

import type { TabSaveState } from "@/app/staff/save-state";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseEvent } from "@/app/staff/event-parse";
import { listItems, listLocations, chooseLocation } from "@/lib/catering-api";
import { confirmQuote, createQuote, getQuote, reviseQuote, sendQuote } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

function notice(path: string, message: string): never {
  redirect(`${path}?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function token(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("/quotes", "The staff session is missing. Sign in again.");
  return session.accessToken;
}

export async function createDraftQuote(form: FormData) {
  const accessToken = await token();
  const locations = await listLocations(accessToken);
  if (!locations.ok) notice("/quotes/new", `GeekAPI refused the locations (${locations.status}): ${locations.detail}`);
  const location = chooseLocation(locations.value, String(form.get("locationId") ?? ""));
  if (!location) notice("/quotes/new", "Choose the location this is for.");
  const items = await listItems(accessToken, location.id);
  if (!items.ok) notice("/quotes/new", `GeekAPI refused the menu (${items.status}): ${items.detail}`);
  const parsed = parseEvent(form, items.value, location.id, location.timeZone);
  if (!parsed.ok) notice("/quotes/new", parsed.detail);
  if (!parsed.value.customerId && !parsed.value.contactName) notice("/quotes/new", "Choose the customer, or enter a contact name.");
  const saved = await createQuote(accessToken, parsed.value);
  if (!saved.ok) notice("/quotes/new", `GeekAPI refused the quote (${saved.status}): ${saved.detail}`);
  redirect(`/quotes/${saved.value.id}`);
}

/**
 * The quote draft's save (Sprint 3.6), through the save bar: every save writes the next version. A stale save answers a conflict so
 * the person's edits stay; any other refusal is shown in the bar.
 */
export async function reviseDraftTab(_previous: TabSaveState, form: FormData): Promise<TabSaveState> {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) return { status: "error", message: "The quote version is missing. Reload it." };
  const session = await readSession(await cookies());
  if (!session) return { status: "error", message: "The staff session is missing. Sign in again." };
  const current = await getQuote(session.accessToken, id);
  if (!current.ok) return { status: "error", message: `GeekAPI refused the quote (${current.status}): ${current.detail}` };
  const [items, places] = await Promise.all([listItems(session.accessToken, current.value.locationId), listLocations(session.accessToken)]);
  if (!items.ok) return { status: "error", message: `GeekAPI refused the menu (${items.status}): ${items.detail}` };
  if (!places.ok) return { status: "error", message: `GeekAPI refused the locations (${places.status}): ${places.detail}` };
  const zone = places.value.find((place) => place.id === current.value.locationId)?.timeZone ?? null;
  const parsed = parseEvent(form, items.value, current.value.locationId, zone);
  if (!parsed.ok) return { status: "error", message: parsed.detail };
  const saved = await reviseQuote(session.accessToken, id, Number(versionRaw), parsed.value);
  if (!saved.ok && saved.status === 409) {
    const fresh = await getQuote(session.accessToken, id);
    return {
      status: "conflict",
      version: fresh.ok ? fresh.value.current.version : Number(versionRaw),
      revision: fresh.ok ? fresh.value.current.versionNumber : current.value.current.versionNumber,
      by: null,
      at: null,
      changes: [],
    };
  }
  if (!saved.ok) return { status: "error", message: `GeekAPI refused the version (${saved.status}): ${saved.detail}` };
  notice(`/quotes/${id}`, `Saved as version ${saved.value.current.versionNumber}.`);
}

export async function sendDraft(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("/quotes", "The quote is missing. Reload it.");
  const accessToken = await token();
  const sent = await sendQuote(accessToken, id);
  if (!sent.ok) notice(`/quotes/${id}`, `GeekAPI refused the link (${sent.status}): ${sent.detail}`);
  redirect(`/quotes/${id}?link=${encodeURIComponent(sent.value.token)}`);
}

export async function confirmDraft(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) notice("/quotes", "The quote version is missing. Reload it.");
  const accessToken = await token();
  const saved = await confirmQuote(accessToken, id, Number(versionRaw));
  if (!saved.ok && saved.status === 409) notice(`/quotes/${id}`, "That confirmation was refused because the quote changed. Reload it and try again.");
  if (!saved.ok) notice(`/quotes/${id}`, `GeekAPI refused the confirmation (${saved.status}): ${saved.detail}`);
  redirect(`/jobs/${saved.value.id}`);
}
