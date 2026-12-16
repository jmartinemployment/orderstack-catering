"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createZone,
  deleteZone,
  minutesField,
  parseFileRetention,
  SERVICE_STYLES,
  updateLocationClocks,
  updateZone,
  parseLocationWrite,
  parseZoneWrite,
  setFileRetention,
  disconnectAccounting,
  setAccountingTax,
  startAccountingConnect,
  subscribeAccountingEvents,
  importEarlierCustomers,
  startLogoUpload,
  updateBusinessSettings,
  updateLocation,
  LOGO_TYPES,
  updateDepositRules,
  updateOrdering,
  saveSpecialMenu,
  deleteSpecialMenu,
  type SpecialMenuWrite,
  setTaxCategory,
  type DepositRule,
  type OrderingSettings,
} from "@/lib/catering-api";
import { parseCharges } from "@/lib/charges-form";
import { savePackDefaults, saveQuoteLists, saveRoom, type PackDefault } from "@/lib/catering-jobs";
import { saveReminderRules } from "@/lib/catering-operations";
import { readSession } from "@/lib/session";

function notice(message: string): never {
  redirect(`/settings?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function accessToken(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("The staff session is missing. Sign in again.");
  return session.accessToken;
}

export async function saveLocation(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The location id is missing.");
  if (!/^\d+$/.test(versionRaw)) notice("The location version is missing. Reload settings.");
  const parsed = parseLocationWrite(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await updateLocation(await accessToken(), id, Number(versionRaw), parsed.value);
  if (!saved.ok && saved.status === 409) notice("That save was refused because the location changed. Reload settings.");
  if (!saved.ok) notice(`Could not save the location : ${saved.detail}`);
  notice(`Saved ${saved.value.name}.`);
}

export async function addZone(form: FormData) {
  const parsed = parseZoneWrite(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await createZone(await accessToken(), parsed.value);
  if (!saved.ok) notice(`Could not save the zone : ${saved.detail}`);
  notice(`Saved zone ${saved.value.name}.`);
}

export async function removeZone(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The zone id is missing.");
  const removed = await deleteZone(await accessToken(), id);
  if (!removed.ok) notice(`Could not save the zone removal : ${removed.detail}`);
  notice(`Removed zone ${removed.value.name}.`);
}

export async function saveFileRetention(form: FormData) {
  const parsed = parseFileRetention(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await setFileRetention(await accessToken(), parsed.value);
  if (!saved.ok) notice(`Could not save the file retention : ${saved.detail}`);
  notice(
    saved.value.days === null
      ? "Delivery photos and signatures are kept until you set a period."
      : `Delivery photos and signatures are now deleted ${saved.value.days} days after upload.`,
  );
}

/** Settings › Clocks (1.2): the loading buffer and each service style's serve duration. Empty leaves a rule unset. */
export async function saveClocks(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The location id is missing.");
  if (!/^\d+$/.test(versionRaw)) notice("The location version is missing. Reload settings.");
  const buffer = minutesField(form.get("loadingBufferMinutes"), "The loading buffer");
  if (typeof buffer === "string") notice(buffer);
  const serveMinutes: Record<string, number> = {};
  for (const [style, label] of SERVICE_STYLES) {
    const minutes = minutesField(form.get(`serve-${style}`), `${label} serve time`, 1);
    if (typeof minutes === "string") notice(minutes);
    if (minutes !== null) serveMinutes[style] = minutes;
  }
  const saved = await updateLocationClocks(await accessToken(), id, Number(versionRaw), { loadingBufferMinutes: buffer, serveMinutes });
  if (!saved.ok && saved.status === 409) notice("That save was refused because the location changed. Reload settings.");
  if (!saved.ok) notice(`Could not save the clocks : ${saved.detail}`);
  notice(`Saved the clocks for ${saved.value.name}.`);
}

/**
 * A delivery zone's travel minutes (1.2) and the ZIP codes it serves (1.4). Empty travel clears it, and driver pickup is then typed
 * by hand for that zone. ZIP codes are one per line or separated by commas; GeekAPI normalizes them and refuses one another zone serves.
 */
export async function saveZone(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The zone id is missing.");
  const travel = minutesField(form.get("travelMinutes"), "Travel");
  if (typeof travel === "string") notice(travel);
  const postalCodes = String(form.get("postalCodes") ?? "").split(/[,;\n\r]+/).map((code) => code.trim()).filter(Boolean);
  const saved = await updateZone(await accessToken(), id, { travelMinutes: travel, postalCodes });
  if (!saved.ok) notice(`Could not save the zone : ${saved.detail}`);
  notice(`Saved zone ${saved.value.name}.`);
}

/** The business's name (1.6). The logo is saved by the uploader once its file is in the bucket. */
export async function saveBusinessName(form: FormData) {
  const name = String(form.get("businessName") ?? "").trim();
  if (!name) notice("A business name is required.");
  const saved = await updateBusinessSettings(await accessToken(), { name, logoKey: null, proposalTerms: null });
  if (!saved.ok) notice(`Could not save the business : ${saved.detail}`);
  notice(`Saved the business name ${saved.value.name}.`);
}

/** Settings › Papers (1.6): the terms and cancellation text frozen onto each proposal version when it is sent. Empty clears it. */
export async function saveProposalTerms(form: FormData) {
  const terms = String(form.get("proposalTerms") ?? "");
  if (terms.length > 20000) notice("Terms are at most 20,000 characters.");
  const saved = await updateBusinessSettings(await accessToken(), { name: null, logoKey: null, proposalTerms: terms });
  if (!saved.ok) notice(`Could not save the terms : ${saved.detail}`);
  notice(saved.value.proposalTerms ? "Saved the terms. Proposals sent from now on carry them." : "Cleared the terms.");
}

/** Step one of a logo upload: a signed PUT link for a file of this type. */
export async function beginLogoUpload(contentType: string): Promise<{ ok: true; key: string; uploadUrl: string } | { ok: false; detail: string }> {
  if (!(LOGO_TYPES as readonly string[]).includes(contentType)) return { ok: false, detail: "A logo is a JPEG, PNG, WebP or SVG image." };
  const session = await readSession(await cookies());
  if (!session) return { ok: false, detail: "The staff session is missing. Sign in again." };
  const started = await startLogoUpload(session.accessToken, contentType);
  return started.ok ? { ok: true, key: started.value.key, uploadUrl: started.value.uploadUrl } : { ok: false, detail: started.detail };
}

/** Step two: the file is in the bucket, so the business now shows it. An empty key removes the logo. */
export async function finishLogoUpload(key: string): Promise<{ ok: true } | { ok: false; detail: string }> {
  const session = await readSession(await cookies());
  if (!session) return { ok: false, detail: "The staff session is missing. Sign in again." };
  const saved = await updateBusinessSettings(session.accessToken, { name: null, logoKey: key, proposalTerms: null });
  return saved.ok ? { ok: true } : { ok: false, detail: saved.detail };
}

/** Settings › Geek-Accounting (P2.1): opens the consent handshake and sends the admin to Geek-Accounting to approve it. */
export async function connectAccounting() {
  const host = (await headers()).get("x-forwarded-host") ?? (await headers()).get("host");
  if (!host) notice("The staff address could not be read.");
  const proto = (await headers()).get("x-forwarded-proto") ?? (host.startsWith("staff.localhost") || host.startsWith("localhost") ? "http" : "https");
  const opened = await startAccountingConnect(await accessToken(), `${proto}://${host}/settings/accounting`);
  if (!opened.ok) notice(`Geek-Accounting could not start the connection (${opened.status}): ${opened.detail}`);
  redirect(opened.value.approveUrl);
}

/** Revokes this business's grant in Geek-Accounting and forgets the workspace. */
export async function disconnectAccountingAction() {
  const done = await disconnectAccounting(await accessToken());
  if (!done.ok) notice(`Geek-Accounting could not be disconnected (${done.status}): ${done.detail}`);
  notice("Disconnected from Geek-Accounting.");
}

/** The tax a taxed job's invoice lines carry in this business's own Geek-Accounting workspace. Empty clears it. */
export async function saveAccountingTax(form: FormData) {
  const taxId = String(form.get("taxId") ?? "").trim() || null;
  const saved = await setAccountingTax(await accessToken(), taxId);
  if (!saved.ok) notice(`Geek-Accounting refused the tax (${saved.status}): ${saved.detail}`);
  notice(taxId ? "Saved the Geek-Accounting tax for taxed jobs." : "Cleared the Geek-Accounting tax. Taxed jobs cannot be invoiced until one is chosen.");
}

/** Brings over earlier accounts and contacts that connecting did not finish (P2.3). */
export async function importEarlierCustomersAction() {
  const done = await importEarlierCustomers(await accessToken());
  if (!done.ok) notice(`Geek-Accounting did not take every earlier customer (${done.status}): ${done.detail}`);
  notice("Every earlier customer is now in Geek-Accounting, with its jobs.");
}

/** Turns on Geek-Accounting's events for a business connected before events were set up (P2.2). */
export async function subscribeAccountingEventsAction() {
  const done = await subscribeAccountingEvents(await accessToken());
  if (!done.ok) notice(`Geek-Accounting events could not be turned on (${done.status}): ${done.detail}`);
  notice("Geek-Accounting now sends this business its changes as they happen.");
}

/** Settings › Charges (Sprint 4.6): what new jobs and quotes start with. Saving an empty form sets "no charges". */
export async function saveDefaultCharges(form: FormData) {
  const parsed = parseCharges(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await updateBusinessSettings(await accessToken(), { name: null, logoKey: null, proposalTerms: null, defaultCharges: parsed.value });
  if (!saved.ok) notice(`Could not save the charges : ${saved.detail}`);
  notice("New jobs and quotes start with these charges. Jobs already saved keep theirs.");
}

/** Settings › Deposits (Sprint 4.3): a location's deposit rules, replaced as a whole. */
export async function saveDepositRules(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) notice("The location version is missing. Reload Settings.");
  let rules: DepositRule[];
  try {
    const raw = JSON.parse(String(form.get("rules") ?? "[]")) as DepositRule[];
    rules = Array.isArray(raw) ? raw.slice(0, 50) : [];
  } catch {
    notice("The deposit rules could not be read. Reload Settings.");
  }
  const saved = await updateDepositRules(await accessToken(), id, Number(versionRaw), rules);
  if (!saved.ok && saved.status === 409) notice("Someone changed this location first. Settings now shows it as it is.");
  if (!saved.ok) notice(`Could not save the deposit rules : ${saved.detail}`);
  notice(rules.length === 0 ? "No deposit rule: the whole total is due at deliver-by." : "Deposit rules saved. Unpaid installments follow them when a job next changes.");
}

/** Settings › Tax (Sprint 4.2): one category's Geek-Accounting tax, or "none". */
export async function saveTaxCategory(form: FormData) {
  const category = String(form.get("category") ?? "").trim();
  const raw = String(form.get("taxId") ?? "");
  if (!category) notice("That tax category is missing.");
  const saved = await setTaxCategory(await accessToken(), category, raw === "none" ? null : raw || null);
  if (!saved.ok) notice(`Could not save the tax : ${saved.detail}`);
  notice("Saved. New lines take this tax; lines already saved keep theirs.");
}

/** Settings › Ordering (Sprint 5.1): the location's storefront settings, replaced as a whole. */
export async function saveOrdering(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(versionRaw)) notice("The location version is missing. Reload Settings.");
  let settings: OrderingSettings;
  try {
    settings = JSON.parse(String(form.get("settings") ?? "{}")) as OrderingSettings;
  } catch {
    notice("The ordering settings could not be read. Reload Settings.");
  }
  const saved = await updateOrdering(await accessToken(), id, Number(versionRaw), settings);
  if (!saved.ok && saved.status === 409) notice("Someone changed this location first. Settings now shows it as it is.");
  if (!saved.ok) notice(saved.status === 400 ? saved.detail : `Could not save the ordering settings : ${saved.detail}`);
  notice("Ordering saved. The storefront's times follow it now.");
}

/** Settings › Special menus (Sprint 5.8): create, or replace under its version. */
export async function saveSpecialMenuForm(form: FormData) {
  const versionRaw = String(form.get("version") ?? "");
  let menu: SpecialMenuWrite;
  try {
    menu = JSON.parse(String(form.get("menu") ?? "{}")) as SpecialMenuWrite;
  } catch {
    notice("The special menu could not be read. Reload Settings.");
  }
  if (menu.id !== null && !/^\d+$/.test(versionRaw)) notice("The special menu's version is missing. Reload Settings.");
  const saved = await saveSpecialMenu(await accessToken(), menu, menu.id === null ? null : Number(versionRaw));
  if (!saved.ok && saved.status === 409) notice(saved.detail || "Someone changed this special menu first. Settings now shows it as it is.");
  if (!saved.ok) notice(saved.status === 400 ? saved.detail : `Could not save the special menu : ${saved.detail}`);
  notice(`${saved.value.name} saved. Its link is /order?menu=${saved.value.slug}.`);
}

export async function deleteSpecialMenuForm(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("That special menu is missing. Reload Settings.");
  const deleted = await deleteSpecialMenu(await accessToken(), id);
  if (!deleted.ok) notice(`Could not save the delete : ${deleted.detail}`);
  notice(`${deleted.value.name} is deleted; its link no longer works.`);
}

/** One item a line, blanks dropped (Settings › Lists). */
function lines(form: FormData, name: string): string[] {
  return String(form.get(name) ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

/**
 * Settings › Lists (Sprint 7.1, 7.7): the reasons a quote can be marked lost, where leads come from, and how many days a sent quote may
 * go unopened, or an opened one unanswered, before Today asks for a follow-up.
 */
export async function saveQuoteListsAction(form: FormData) {
  const unopened = Number(form.get("followUpUnopenedDays"));
  const unanswered = Number(form.get("followUpUnansweredDays"));
  if (!Number.isInteger(unopened) || !Number.isInteger(unanswered)) notice("Follow-up days are whole numbers from 1 to 30.");
  const saved = await saveQuoteLists(await accessToken(), {
    lostReasons: lines(form, "lostReasons"),
    leadSources: lines(form, "leadSources"),
    followUpUnopenedDays: unopened,
    followUpUnansweredDays: unanswered,
  });
  if (!saved.ok) notice(saved.status === 400 ? saved.detail : `Could not save the lists : ${saved.detail}`);
  notice(`Saved ${saved.value.lostReasons.length} lost reasons, ${saved.value.leadSources.length} lead sources and the follow-up days.`);
}

/** Settings › Rooms (Sprint 8.4): a new room, or a room's name, seats and whether it is offered. */
export async function saveRoomAction(form: FormData) {
  const id = String(form.get("id") ?? "");
  const locationId = String(form.get("locationId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const capacity = Number(form.get("capacity"));
  if (!/^[0-9a-f-]{36}$/i.test(locationId)) notice("Choose the location the room is at.");
  if (!name) notice("A room needs a name.");
  if (!Number.isInteger(capacity) || capacity < 1) notice("A room seats at least 1 guest.");
  const saved = await saveRoom(await accessToken(), /^[0-9a-f-]{36}$/i.test(id) ? id : null, { locationId, name, capacity, active: form.get("active") === "on" });
  if (!saved.ok) notice(saved.status === 400 ? saved.detail : `Could not save the room : ${saved.detail}`);
  notice(`${saved.value.name} saved: seats ${saved.value.capacity}${saved.value.active ? "" : ", not offered"}.`);
}

/** Settings › Papers (Sprint 8.5): each service style's pack defaults. A line with no name is dropped. */
export async function savePackDefaultsAction(form: FormData) {
  const styles: Record<string, PackDefault[]> = {};
  for (const [style] of SERVICE_STYLES) {
    const lines: PackDefault[] = [];
    for (let i = 0; form.has(`${style}.${i}.name`); i += 1) {
      const name = String(form.get(`${style}.${i}.name`) ?? "").trim();
      if (!name) continue;
      lines.push({ name, quantity: Number(form.get(`${style}.${i}.quantity`)), perGuests: Number(form.get(`${style}.${i}.per`)) });
    }
    styles[style] = lines;
  }
  const saved = await savePackDefaults(await accessToken(), { styles });
  if (!saved.ok) notice(saved.status === 400 ? saved.detail : `Could not save the pack defaults : ${saved.detail}`);
  notice("Pack defaults saved. Pack lists print them from the next save of each job.");
}

export async function saveReminderRulesAction(form: FormData) {
  const enabled = form.get("enabled") === "on";
  const headcountHoursBefore = Number(form.get("headcountHoursBefore"));
  const depositDaysBefore = Number(form.get("depositDaysBefore"));
  const eventEveHoursBefore = Number(form.get("eventEveHoursBefore"));
  const postEventHoursAfter = Number(form.get("postEventHoursAfter"));
  const saved = await saveReminderRules(await accessToken(), {
    enabled,
    headcountHoursBefore,
    depositDaysBefore,
    eventEveHoursBefore,
    postEventHoursAfter,
  });
  if (!saved.ok) {
    redirect(`/settings?tab=lists&notice=${encodeURIComponent(saved.detail.slice(0, 300))}`);
  }
  redirect(
    `/settings?tab=lists&notice=${encodeURIComponent(
      saved.value.enabled
        ? "Automated client reminders enabled and scheduled for upcoming events."
        : "Automated client reminders paused.",
    )}`,
  );
}
