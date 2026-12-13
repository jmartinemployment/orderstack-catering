"use server";

import type { TabSaveState } from "@/app/staff/save-state";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseEvent } from "@/app/staff/event-parse";
import { listItems, listLocations } from "@/lib/catering-api";
import {
  confirmQuote,
  createLeadQuote as postLeadQuote,
  duplicateQuote,
  getQuote,
  logQuoteActivity,
  markQuoteContacted,
  markQuoteLost,
  reopenQuote,
  reviseQuote,
  sendQuote,
  setQuoteFollowUp,
} from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

const QUOTE_ID = /^[0-9a-f-]{36}$/i;

function notice(path: string, message: string): never {
  redirect(`${path}?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function token(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("/quotes", "The staff session is missing. Sign in again.");
  return session.accessToken;
}

/**
 * /quotes/new (Sprint 7.6): the request's fields and the lead source. First name is required, and an email or a phone so someone can
 * reply. Saving creates the lead and its draft; the quote opens on its Request tab.
 */
export async function createLeadQuote(form: FormData) {
  const text = (name: string, max: number) => {
    const value = String(form.get(name) ?? "").trim();
    return value ? value.slice(0, max) : null;
  };
  const locationId = String(form.get("locationId") ?? "");
  if (!QUOTE_ID.test(locationId)) notice("/quotes/new", "Choose the location this is for.");
  const first = text("firstName", 60);
  if (!first) notice("/quotes/new", "A first name is required.");
  const email = text("email", 200);
  const phone = text("phone", 40);
  if (!email && !phone) notice("/quotes/new", "Leave an email or a phone number so someone can reply.");
  const guestsRaw = text("approximateGuests", 6);
  const guests = guestsRaw ? Number(guestsRaw) : null;
  if (guests !== null && (!Number.isInteger(guests) || guests < 1)) notice("/quotes/new", "Guests is a whole number, at least 1.");
  const date = text("eventDate", 10);
  const style = text("serviceStyle", 20);
  const accessToken = await token();
  const saved = await postLeadQuote(accessToken, {
    locationId,
    contactName: [first, text("lastName", 60)].filter(Boolean).join(" "),
    contactEmail: email,
    contactPhone: phone,
    company: text("company", 120),
    eventDate: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    approximateGuests: guests,
    serviceStyle: style && style !== "not_sure" ? style : null,
    budget: text("budget", 60),
    message: text("message", 2000),
    source: text("source", 60),
  });
  if (!saved.ok) notice("/quotes/new", saved.status === 400 ? saved.detail : `GeekAPI refused the quote (${saved.status}): ${saved.detail}`);
  redirect(`/quotes/${saved.value.id}?tab=request`);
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

/**
 * Send (Sprint 6.5, 6.6, 6.10): version N alone, or two or three versions offered together, with the link's last day and the day
 * choices close. GeekAPI emails the client from the business and records where it went.
 */
export async function sendDraft(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("/quotes", "The quote is missing. Reload it.");
  const versionIds = form.getAll("versionIds").map(String).filter((v) => /^[0-9a-f-]{36}$/i.test(v));
  if (form.get("together") && (versionIds.length < 2 || versionIds.length > 3)) notice(`/quotes/${id}`, "Tick two or three versions to offer together.");
  const day = (name: string) => {
    const value = String(form.get(name) ?? "");
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  };
  const accessToken = await token();
  const sent = await sendQuote(accessToken, id, { versionIds: form.get("together") ? versionIds : null, expiresOn: day("expiresOn"), choicesLockOn: day("choicesLockOn") });
  if (!sent.ok) notice(`/quotes/${id}`, `GeekAPI refused the link (${sent.status}): ${sent.detail}`);
  const what = sent.value.versionNumbers.length > 1 ? `Versions ${sent.value.versionNumbers.join(" and ")} sent together` : `Version ${sent.value.versionNumber} sent`;
  const message = sent.value.emailedTo ? `${what} and emailed to ${sent.value.emailedTo}.` : `${what}. No email went out: copy the link below.`;
  redirect(`/quotes/${id}?link=${encodeURIComponent(sent.value.token)}&notice=${encodeURIComponent(message)}`);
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

// ---- Sprint 7: the pipeline --------------------------------------------------------------------------------------------------------


/** Where to land after an action: the page it came from (the list, the board or the quote), never another site. */
function back(form: FormData, id: string): string {
  const raw = String(form.get("back") ?? "");
  return raw.startsWith("/quotes") && !raw.startsWith("//") ? raw : `/quotes/${id}`;
}

/** Puts the notice on the path, keeping its own query (?view=board&stage=new). */
function landing(path: string, message: string): never {
  const [base, query] = path.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("notice", message.slice(0, 300));
  redirect(`${base}?${params.toString()}`);
}

async function actor(): Promise<{ accessToken: string; name: string | null }> {
  const session = await readSession(await cookies());
  if (!session) notice("/quotes", "The staff session is missing. Sign in again.");
  return { accessToken: session.accessToken, name: session.user.name ?? session.user.email ?? null };
}

function quoteId(form: FormData): string {
  const id = String(form.get("id") ?? "");
  if (!QUOTE_ID.test(id)) notice("/quotes", "The quote is missing. Reload it.");
  return id;
}

/** Mark contacted (7.1, 7.3). */
export async function markContacted(form: FormData) {
  const id = quoteId(form);
  const me = await actor();
  const saved = await markQuoteContacted(me.accessToken, id, me.name);
  if (!saved.ok) landing(back(form, id), saved.status === 400 ? saved.detail : `GeekAPI refused it (${saved.status}): ${saved.detail}`);
  landing(back(form, id), "Marked contacted.");
}

/** Mark lost (7.1): only with a reason from Settings › Lists. The client's link stops working. */
export async function markLost(form: FormData) {
  const id = quoteId(form);
  const reason = String(form.get("reason") ?? "").trim();
  const note = String(form.get("note") ?? "").trim();
  if (!reason) landing(back(form, id), "Choose why the quote was lost.");
  const me = await actor();
  const saved = await markQuoteLost(me.accessToken, id, reason.slice(0, 60), note ? note.slice(0, 2000) : null, me.name);
  if (!saved.ok) landing(back(form, id), saved.status === 400 ? saved.detail : `GeekAPI refused it (${saved.status}): ${saved.detail}`);
  landing(back(form, id), `Marked lost: ${saved.value.pipeline?.lostReason ?? reason}.`);
}

export async function reopenLost(form: FormData) {
  const id = quoteId(form);
  const me = await actor();
  const saved = await reopenQuote(me.accessToken, id, me.name);
  if (!saved.ok) landing(back(form, id), saved.status === 400 ? saved.detail : `GeekAPI refused it (${saved.status}): ${saved.detail}`);
  landing(back(form, id), "Reopened. Send it again to give the client a working link.");
}

/** The follow-up day (7.4); an empty day clears it. */
export async function setFollowUp(form: FormData) {
  const id = quoteId(form);
  const raw = String(form.get("followUpOn") ?? "");
  const on = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  const me = await actor();
  const saved = await setQuoteFollowUp(me.accessToken, id, on);
  if (!saved.ok) landing(back(form, id), saved.status === 400 ? saved.detail : `GeekAPI refused it (${saved.status}): ${saved.detail}`);
  landing(back(form, id), on ? `Follow up on ${on}.` : "No follow-up set.");
}

/** Log a follow-up, a call or a note (7.4); a follow-up or call moves the follow-up day forward (7.7). */
export async function logActivity(form: FormData) {
  const id = quoteId(form);
  const kind = String(form.get("kind") ?? "");
  if (kind !== "follow_up" && kind !== "call" && kind !== "note") landing(back(form, id), "Log a follow-up, a call or a note.");
  const body = String(form.get("body") ?? "").trim();
  const me = await actor();
  const saved = await logQuoteActivity(me.accessToken, id, kind, body ? body.slice(0, 2000) : null, me.name);
  if (!saved.ok) landing(back(form, id), saved.status === 400 ? saved.detail : `GeekAPI refused it (${saved.status}): ${saved.detail}`);
  const next = saved.value.pipeline?.followUpOn;
  const what = kind === "note" ? "Note saved." : kind === "call" ? "Call logged." : "Follow-up logged.";
  landing(back(form, id), kind !== "note" && next ? `${what} Next follow-up ${next}.` : what);
}

/** Duplicate (7.4): a new quote with this one's client and current version as its draft. */
export async function duplicate(form: FormData) {
  const id = quoteId(form);
  const me = await actor();
  const copy = await duplicateQuote(me.accessToken, id);
  if (!copy.ok) landing(back(form, id), `GeekAPI refused the copy (${copy.status}): ${copy.detail}`);
  redirect(`/quotes/${copy.value.id}?notice=${encodeURIComponent("A copy of the quote, as a new draft.")}`);
}
