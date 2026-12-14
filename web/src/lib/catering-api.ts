import "server-only";
import type { ChoiceGroup } from "@/lib/choices";
import type { Charges } from "@/lib/catering-jobs";
import { isTimeZone } from "@/lib/local-time";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import { sampleItems, sampleLocations, sampleZones } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";

export interface CateringLocation {
  id: string;
  name: string;
  taxRatePpm: number | null;
  dailyGuestCap: number | null;
  /** Jobs per local day before the capacity meter warns (Sprint 2.6); null is no cap. */
  dailyJobCap?: number | null;
  /** Settings › Deposits (Sprint 4.3). */
  depositRules?: DepositRule[] | null;
  /** Settings › Ordering (Sprint 5.1); the stated defaults until the business saves its own. */
  ordering?: OrderingSettings | null;
  version: number;
  /** IANA zone (1.1); null until set, and then no times are shown for the location. */
  timeZone: string | null;
  /** Minutes from kitchen ready to driver pickup (1.2); null until set. */
  loadingBufferMinutes?: number | null;
  /** Default serve duration per service style, in minutes (1.2). A style not named derives no serve end. */
  serveMinutes?: Record<string, number> | null;
  /** The business's own promise on /quote (1.5), such as "2 business hours"; null promises no time. */
  quoteReplyTime?: string | null;
}

export interface CateringDeliveryZone {
  id: string;
  locationId: string;
  name: string;
  minimumSubtotalCents: number;
  feeCents: number;
  /** Minutes from driver pickup to deliver-by (1.2); null until set. */
  travelMinutes?: number | null;
  /** The normalized postal codes the zone serves (1.4); one code belongs to one zone at a location. */
  postalCodes?: string[] | null;
}

export function formatTaxPercent(ppm: number | null | undefined): string {
  if (ppm == null) return "";
  return (ppm / 10000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

export interface CateringItem {
  id: string;
  locationId: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  leadTimeMinutes: number;
  minQty: number | null;
  maxQty: number | null;
  unitPriceCents: number;
  version: number;
  /** Sprint 2.3: how the item is listed, what it contains, and where it shows. */
  category?: string | null;
  description?: string | null;
  photoKey?: string | null;
  /** A short-lived signed link to the photo. */
  photoUrl?: string | null;
  allergens?: string[] | null;
  dietaryTags?: string[] | null;
  taxCategory?: string | null;
  onStorefront?: boolean;
  active?: boolean;
  /** Sprint 4.5: what one unit costs the business; staff-only. */
  unitCostCents?: number | null;
  /** Sprint 5.3: the item's choice groups ("Sides, choose 2"). */
  choiceGroups?: ChoiceGroup[] | null;
  /** Sprint 8.5: what the item needs packed, scaled by how many are ordered. */
  equipment?: Equipment[] | null;
}

/** Sprint 8.5: `quantity` of `name` for every `perUnits` ordered, rounded up. */
export interface Equipment {
  name: string;
  quantity: number;
  perUnits: number;
}

/** An item's details (Sprint 2.3). Allergens come from the business's allergen list (Settings › Lists). */
export interface MenuItemDetails {
  category: string | null;
  description: string | null;
  photoKey: string | null;
  allergens: string[];
  dietaryTags: string[];
  taxCategory: string | null;
  onStorefront: boolean;
  active: boolean;
  unitCostCents: number | null;
  /** Sprint 5.3: the item's choice groups, replaced as a whole. */
  choiceGroups: ChoiceGroup[];
}

export interface MenuLists {
  allergenList: "us" | "uk_eu";
  allergens: { key: string; label: string }[];
  dietaryTags: { key: string; label: string }[];
}

export type CateringResult<T> = { ok: true; value: T } | { ok: false; status: number; detail: string };

async function readDetail(response: Response): Promise<string> {
  const text = (await response.text()).trim();
  if (!text) return `GeekAPI answered ${response.status}.`;
  try {
    const body = JSON.parse(text) as { title?: string; detail?: string; error?: string };
    return body.detail || body.title || body.error || text.slice(0, 300);
  } catch {
    return text.slice(0, 300);
  }
}

async function geekApi(path: string, accessToken: string, init?: RequestInit): Promise<Response> {
  if (await sampleOn()) return new Response("The demo book is not saved.", { status: 409 });
  return fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(await businessHeader(accessToken)),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
}

export async function listLocations(accessToken: string): Promise<CateringResult<CateringLocation[]>> {
  if (await sampleOn()) return { ok: true, value: sampleLocations() };
  const response = await geekApi("/api/catering/locations", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringLocation[] };
}

export async function updateLocation(
  accessToken: string,
  id: string,
  version: number,
  write: { taxRatePpm: number | null; dailyGuestCap: number | null; dailyJobCap: number | null; timeZone: string | null; quoteReplyTime: string },
): Promise<CateringResult<CateringLocation>> {
  const response = await geekApi(`/api/catering/locations/${id}`, accessToken, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "If-Match": `"${version}"`,
    },
    body: JSON.stringify(write),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringLocation };
}

/** How long delivery proof photos and signatures are kept, in days. Null keeps them forever. Admin only. */
export async function getFileRetention(accessToken: string): Promise<CateringResult<{ days: number | null }>> {
  if (await sampleOn()) return { ok: true, value: { days: null } };
  const response = await geekApi("/api/catering/files/retention", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { days: number | null } };
}

/** Sets the retention in days, or clears it with null. Menu photos and logos are never deleted by it. */
export async function setFileRetention(accessToken: string, days: number | null): Promise<CateringResult<{ days: number | null }>> {
  const response = await geekApi("/api/catering/files/retention", accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ days }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { days: number | null } };
}

/** The retention field: empty keeps files forever, otherwise whole days from 1 to 36500. */
export function parseFileRetention(form: FormData): { ok: true; value: number | null } | { ok: false; detail: string } {
  const raw = String(form.get("retentionDays") ?? "").trim();
  if (raw === "") return { ok: true, value: null };
  if (!/^\d+$/.test(raw)) return { ok: false, detail: "Enter a whole number of days, or leave it empty to keep files forever." };
  const days = Number(raw);
  if (days < 1 || days > 36500) return { ok: false, detail: "Keep files for 1 to 36500 days, or leave it empty to keep them forever." };
  return { ok: true, value: days };
}

export async function listZones(accessToken: string, locationId: string): Promise<CateringResult<CateringDeliveryZone[]>> {
  if (await sampleOn()) return { ok: true, value: sampleZones(locationId) };
  const response = await geekApi(`/api/catering/zones?locationId=${encodeURIComponent(locationId)}`, accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringDeliveryZone[] };
}

export async function createZone(
  accessToken: string,
  write: { locationId: string; name: string; minimumSubtotalCents: number; feeCents: number; travelMinutes: number | null },
): Promise<CateringResult<CateringDeliveryZone>> {
  const response = await geekApi("/api/catering/zones", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(write),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringDeliveryZone };
}

/** Sets a zone's travel minutes (1.2); null clears them. */
/** A zone's travel minutes (1.2) and the postal codes it serves (1.4). */
export async function updateZone(
  accessToken: string,
  id: string,
  values: { travelMinutes: number | null; postalCodes: string[] },
): Promise<CateringResult<CateringDeliveryZone>> {
  const response = await geekApi(`/api/catering/zones/${id}`, accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringDeliveryZone };
}

/** Sets a location's clock rules (1.2): the loading buffer and each service style's serve duration. */
export async function updateLocationClocks(
  accessToken: string,
  id: string,
  version: number,
  write: { loadingBufferMinutes: number | null; serveMinutes: Record<string, number> },
): Promise<CateringResult<CateringLocation>> {
  const response = await geekApi(`/api/catering/locations/${id}/clocks`, accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify(write),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringLocation };
}

/** Optional whole minutes, 0 to 1440: empty is null; anything else is a message. */
export function minutesField(raw: FormDataEntryValue | null, label: string, minimum = 0): number | null | string {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  if (!/^\d+$/.test(value) || Number(value) < minimum || Number(value) > 1440) return `${label} is ${minimum} to 1440 minutes, or empty.`;
  return Number(value);
}

export const SERVICE_STYLES: readonly (readonly [string, string])[] = [
  ["pickup", "Pickup"],
  ["drop_off", "Drop-off"],
  ["buffet", "Buffet"],
  ["plated", "Plated"],
  ["on_site", "On-site"],
  ["party_room", "Party room"],
];

/** The clock rules a form needs (1.2), from the location and its zones. */
export function clockRulesFor(location: CateringLocation, zones: CateringDeliveryZone[]) {
  if (!location.timeZone) return null;
  return {
    zone: location.timeZone,
    loadingBufferMinutes: location.loadingBufferMinutes ?? null,
    serveMinutes: location.serveMinutes ?? {},
    travelMinutesByZone: Object.fromEntries(zones.map((zone) => [zone.id, zone.travelMinutes ?? null])),
  };
}

export async function deleteZone(accessToken: string, id: string): Promise<CateringResult<CateringDeliveryZone>> {
  const response = await geekApi(`/api/catering/zones/${id}`, accessToken, { method: "DELETE" });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringDeliveryZone };
}

export function parseLocationWrite(
  form: FormData,
): { ok: true; value: { taxRatePpm: number | null; dailyGuestCap: number | null; dailyJobCap: number | null; timeZone: string | null; quoteReplyTime: string } } | { ok: false; detail: string } {
  const tax = taxPpm(String(form.get("taxPercent") ?? ""));
  if (typeof tax === "string") return { ok: false, detail: tax };
  // 1.5: empty clears the promise, and /quote then promises no time.
  const quoteReplyTime = String(form.get("quoteReplyTime") ?? "").trim();
  if (quoteReplyTime.length > 60) return { ok: false, detail: "A quote reply time is at most 60 characters, such as \"2 business hours\"." };
  const zoneRaw = String(form.get("timeZone") ?? "").trim();
  if (zoneRaw && !isTimeZone(zoneRaw)) return { ok: false, detail: "Choose a time zone from the list, such as America/New_York." };
  const timeZone = zoneRaw || null;
  const capRaw = String(form.get("dailyGuestCap") ?? "").trim();
  if (capRaw && !/^[1-9]\d*$/.test(capRaw)) return { ok: false, detail: "A daily guest cap is a positive whole number, or empty." };
  const jobCapRaw = String(form.get("dailyJobCap") ?? "").trim();
  if (jobCapRaw && !/^[1-9]\d*$/.test(jobCapRaw)) return { ok: false, detail: "A daily job cap is a positive whole number, or empty." };
  return {
    ok: true,
    value: { taxRatePpm: tax, dailyGuestCap: capRaw ? Number(capRaw) : null, dailyJobCap: jobCapRaw ? Number(jobCapRaw) : null, timeZone, quoteReplyTime },
  };
}

export function parseZoneWrite(
  form: FormData,
): { ok: true; value: { locationId: string; name: string; minimumSubtotalCents: number; feeCents: number; travelMinutes: number | null } } | { ok: false; detail: string } {
  const locationId = String(form.get("locationId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(locationId)) return { ok: false, detail: "A location is required." };
  if (!name) return { ok: false, detail: "A zone name is required." };
  const minimum = cents(String(form.get("minimum") ?? "") || "0");
  const fee = cents(String(form.get("fee") ?? "") || "0");
  if (minimum === null || fee === null) return { ok: false, detail: "A zone minimum and fee are dollar amounts with at most two decimal places." };
  const travel = minutesField(form.get("travelMinutes"), "Travel");
  if (typeof travel === "string") return { ok: false, detail: travel };
  return { ok: true, value: { locationId, name, minimumSubtotalCents: minimum, feeCents: fee, travelMinutes: travel } };
}

function taxPpm(raw: string): number | null | string {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,3})?$/.test(trimmed)) return "Tax rate is a percent with at most three decimal places, or empty.";
  const ppm = Math.round(Number(trimmed) * 10000);
  if (ppm > 1_000_000) return "Tax rate cannot exceed 100%.";
  return ppm;
}

export async function listItems(accessToken: string, locationId: string): Promise<CateringResult<CateringItem[]>> {
  if (await sampleOn()) return { ok: true, value: sampleItems(locationId) };
  const response = await geekApi(`/api/catering/items?locationId=${encodeURIComponent(locationId)}`, accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringItem[] };
}

export interface MenuWrite {
  locationId: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  leadTimeMinutes: number;
  minQty: number | null;
  maxQty: number | null;
  unitPriceCents: number;
  details: MenuItemDetails;
}

export function parseMenuWrite(form: FormData): { ok: true; value: MenuWrite } | { ok: false; detail: string } {
  const locationId = String(form.get("locationId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const pricingMode = String(form.get("pricingMode") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(locationId)) return { ok: false, detail: "A location is required." };
  if (!name) return { ok: false, detail: "A name is required." };
  if (pricingMode !== "per_person" && pricingMode !== "fixed") {
    return { ok: false, detail: "Pricing mode must be per person or fixed." };
  }
  const servingsRaw = String(form.get("servings") ?? "").trim();
  let servings: number | null = null;
  if (servingsRaw) {
    if (!/^\d+$/.test(servingsRaw)) return { ok: false, detail: "Servings must be a whole number." };
    servings = Number(servingsRaw);
  }
  if (pricingMode === "per_person" && (servings === null || servings < 1)) {
    return { ok: false, detail: "A per-person item requires servings of at least 1." };
  }
  if (pricingMode === "fixed" && servings !== null) {
    return { ok: false, detail: "A fixed item has no servings." };
  }
  const leadRaw = String(form.get("leadTimeMinutes") ?? "").trim();
  if (!/^\d+$/.test(leadRaw)) return { ok: false, detail: "Lead time must be zero or more minutes." };
  const price = cents(String(form.get("unitPrice") ?? ""));
  if (price === null) return { ok: false, detail: "Unit price must be a dollar amount with at most two decimal places." };
  const minQty = optionalQty(form.get("minQty"), "Minimum quantity");
  if (typeof minQty === "string") return { ok: false, detail: minQty };
  const maxQty = optionalQty(form.get("maxQty"), "Maximum quantity");
  if (typeof maxQty === "string") return { ok: false, detail: maxQty };
  if (minQty !== null && maxQty !== null && minQty > maxQty) {
    return { ok: false, detail: "Minimum quantity cannot exceed maximum quantity." };
  }
  return {
    ok: true,
    value: {
      locationId,
      name,
      pricingMode,
      servings,
      leadTimeMinutes: Number(leadRaw),
      minQty,
      maxQty,
      unitPriceCents: price,
      details: {
        category: text(form, "category", 60),
        description: text(form, "description", 1000),
        photoKey: text(form, "photoKey", 300),
        allergens: form.getAll("allergens").map(String).filter((a) => /^[a-z_]{2,30}$/.test(a)),
        dietaryTags: form.getAll("dietaryTags").map(String).filter((t) => /^[a-z_]{2,30}$/.test(t)),
        taxCategory: text(form, "taxCategory", 50),
        onStorefront: form.get("onStorefront") === "on",
        active: form.get("active") === "on",
        unitCostCents: costCents(String(form.get("unitCost") ?? "")),
        choiceGroups: choiceGroupsOf(String(form.get("choiceGroups") ?? "[]")),
      },
    },
  };
}

/** The Choices section's groups (Sprint 5.3); GeekAPI checks names, bounds and options. */
function choiceGroupsOf(raw: string): ChoiceGroup[] {
  try {
    const parsed = JSON.parse(raw) as ChoiceGroup[];
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

/** A cost typed in dollars; empty or not an amount is "not known". */
function costCents(raw: string): number | null {
  const value = raw.trim().replace(/^\$/, "");
  return /^\d+(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : null;
}

function text(form: FormData, name: string, max: number): string | null {
  const value = String(form.get(name) ?? "").trim();
  return value ? value.slice(0, max) : null;
}

function cents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

function optionalQty(value: FormDataEntryValue | null, label: string): number | null | string {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) return `${label} must be a whole number.`;
  return Number(raw);
}

export async function createItem(accessToken: string, write: MenuWrite): Promise<CateringResult<CateringItem>> {
  const response = await geekApi("/api/catering/items", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(write),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringItem };
}

export async function updateItem(
  accessToken: string,
  id: string,
  version: number,
  write: MenuWrite,
): Promise<CateringResult<CateringItem> & { current?: CateringItem }> {
  const response = await geekApi(`/api/catering/items/${id}`, accessToken, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "If-Match": `"${version}"`,
    },
    body: JSON.stringify({
      name: write.name,
      pricingMode: write.pricingMode,
      servings: write.servings,
      leadTimeMinutes: write.leadTimeMinutes,
      minQty: write.minQty,
      maxQty: write.maxQty,
      unitPriceCents: write.unitPriceCents,
      details: write.details,
    }),
  });
  // A stale save (409) answers the item as it is saved now (Sprint 2.3), so the editor can show it beside the person's edits.
  if (response.status === 409) {
    const text = await response.text();
    try {
      const current = JSON.parse(text) as CateringItem;
      if (current?.id === id) return { ok: false, status: 409, detail: "The menu item changed.", current };
    } catch {
      // Not the item.
    }
    return { ok: false, status: 409, detail: text.slice(0, 300) || "The menu item changed." };
  }
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringItem };
}

export function dollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * The location a new job or quote is for (P1.1): the business's only location, or the one the person chose. Never the first of
 * several. Null with several and no choice, so the page asks instead of guessing. The location switcher (2.1) will supply the choice.
 */
export function chooseLocation(locations: CateringLocation[], chosen: string | null | undefined): CateringLocation | null {
  if (locations.length === 1) return locations[0];
  return locations.find((l) => l.id === chosen) ?? null;
}

/** The active business's own settings (1.6): its name and logo (Settings › Location) and its proposal terms (Settings › Papers). */
export interface BusinessSettings {
  name: string;
  logoKey: string | null;
  logoUrl: string | null;
  proposalTerms: string | null;
  /** Settings › Lists (Sprint 2.3): the allergen list menu items use. */
  allergenList?: "us" | "uk_eu";
  /** Settings › Charges (Sprint 4.6): what new jobs start with; null until set. */
  defaultCharges?: Charges | null;
}

/** A deposit rule (Sprint 4.3): null channel or style matches any. */
export interface DepositRule {
  channel: "phone" | "storefront" | "proposal" | null;
  serviceStyle: string | null;
  depositPpm: number;
  balanceDaysBefore: number;
}

/** The first sign-in checklist (Sprint 4.6). */
export interface SetupStep {
  key: string;
  label: string;
  done: boolean;
  href: string;
}

/** Settings › Tax (Sprint 4.2). A category with mapped and a null taxId is "no tax". */
export interface TaxSettings {
  categories: { category: string; label: string; mapped: boolean; taxId: string | null }[];
  taxes: { id: string; name: string; rate: number; isActive: boolean; effectiveFrom: string | null; retiredFrom: string | null; replacedByTaxId: string | null }[];
}

export async function getSetup(accessToken: string): Promise<CateringResult<{ steps: SetupStep[]; done: number; complete: boolean }>> {
  if (await sampleOn()) return { ok: true, value: { steps: [], done: 0, complete: true } };
  const response = await geekApi("/api/catering/setup", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { steps: SetupStep[]; done: number; complete: boolean } };
}

export async function getTaxSettings(accessToken: string): Promise<CateringResult<TaxSettings>> {
  if (await sampleOn()) return { ok: false, status: 404, detail: "The demo book keeps no taxes." };
  const response = await geekApi("/api/catering/business/accounting/tax-categories", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as TaxSettings };
}

export async function setTaxCategory(accessToken: string, category: string, taxId: string | null): Promise<CateringResult<TaxSettings>> {
  const response = await geekApi("/api/catering/business/accounting/tax-categories", accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, taxId }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as TaxSettings };
}

export type Weekday = "Sunday" | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday";

/** "Orders for Monday close Friday 2:00 pm" (Sprint 5.1). closesAt is "HH:mm:ss" in the location's time. */
export interface OrderingCutoff {
  forDay: Weekday;
  closesDay: Weekday;
  closesAt: string;
}

export interface BlockedDay {
  date: string;
  reason: string;
  /** Sprint 8.3: the storefront takes no orders that day either (the default). */
  closeOnline?: boolean;
}

/**
 * Settings › Ordering (Sprint 5.1). Times are "HH:mm:ss" in the location's time. capacityKind is "orders" or "dollars" (then
 * capacityPerSlot is cents); null is no cap. A null field takes its stated default (30-minute slots, 10:00 am to 7:00 pm, 24 hours'
 * notice, pickup and drop-off online).
 */
export interface OrderingSettings {
  slotMinutes: number;
  opensAt?: string | null;
  closesAt?: string | null;
  deliveryFrom?: string | null;
  deliveryUntil?: string | null;
  leadHours: number;
  capacityKind?: "orders" | "dollars" | null;
  capacityPerSlot?: number | null;
  cutoffs?: OrderingCutoff[] | null;
  autoAcceptLimitCents?: number | null;
  onlineStyles?: string[] | null;
  blockedDays?: BlockedDay[] | null;
}

export async function updateOrdering(accessToken: string, id: string, version: number, settings: OrderingSettings): Promise<CateringResult<CateringLocation>> {
  const response = await geekApi(`/api/catering/locations/${id}/ordering`, accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify({ settings }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringLocation };
}

export async function updateDepositRules(accessToken: string, id: string, version: number, rules: DepositRule[]): Promise<CateringResult<CateringLocation>> {
  const response = await geekApi(`/api/catering/locations/${id}/deposit-rules`, accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify({ rules }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringLocation };
}

export async function getBusinessSettings(accessToken: string): Promise<CateringResult<BusinessSettings>> {
  const response = await geekApi("/api/catering/business/settings", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as BusinessSettings };
}

/** A null field is left as it is; an empty logo key or terms clears it. */
export async function updateBusinessSettings(
  accessToken: string,
  write: { name: string | null; logoKey: string | null; proposalTerms: string | null; allergenList?: "us" | "uk_eu" | null; defaultCharges?: Charges },
): Promise<CateringResult<BusinessSettings>> {
  const response = await geekApi("/api/catering/business/settings", accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(write),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as BusinessSettings };
}

export const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"] as const;

/** A signed upload for a new logo (P1.5): the browser PUTs the file to uploadUrl, then the key is saved on the business. */
/** The allergen list the business chose and the dietary tags, for the item editor (Sprint 2.3). */
export async function getMenuLists(accessToken: string): Promise<CateringResult<MenuLists>> {
  if (await sampleOn()) {
    return { ok: true, value: {
      allergenList: "us",
      allergens: [
        { key: "milk", label: "Milk" }, { key: "eggs", label: "Eggs" }, { key: "fish", label: "Fish" }, { key: "shellfish", label: "Crustacean shellfish" },
        { key: "tree_nuts", label: "Tree nuts" }, { key: "peanuts", label: "Peanuts" }, { key: "wheat", label: "Wheat" },
        { key: "soybeans", label: "Soybeans" }, { key: "sesame", label: "Sesame" },
      ],
      dietaryTags: [
        { key: "vegetarian", label: "Vegetarian" }, { key: "vegan", label: "Vegan" }, { key: "gluten_free", label: "Gluten-free" },
        { key: "halal", label: "Halal" }, { key: "kosher", label: "Kosher" },
      ],
    } };
  }
  const response = await geekApi("/api/catering/menu-lists", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as MenuLists };
}

/** A signed upload link for a menu item photo (Sprint 2.3); the bytes go straight to the bucket. */
export async function startMenuPhotoUpload(
  accessToken: string,
  contentType: string,
): Promise<CateringResult<{ key: string; uploadUrl: string; contentType: string }>> {
  const response = await geekApi("/api/catering/files/uploads", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ purpose: "menu", contentType }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { key: string; uploadUrl: string; contentType: string } };
}

export async function startLogoUpload(
  accessToken: string,
  contentType: string,
): Promise<CateringResult<{ key: string; uploadUrl: string; contentType: string }>> {
  const response = await geekApi("/api/catering/files/uploads", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ purpose: "logo", contentType }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { key: string; uploadUrl: string; contentType: string } };
}

/** Settings › Geek-Accounting (P2.1): which workspace this business reaches, if any. */
export interface AccountingStatus {
  configured: boolean;
  connected: boolean;
  companyId: string | null;
  orgSlug: string | null;
  orgName: string | null;
  connectedAt: string | null;
  /** The workspace tax a taxed job's lines carry (until per-category tax mapping); null until an admin chooses one. */
  defaultTaxId: string | null;
  /** Geek-Accounting sends this business its changes as they happen (P2.2). */
  eventsOn: boolean;
  /** Accounts and contacts from before customers lived in Geek-Accounting, still to be brought over (P2.3). */
  earlierCustomers?: number;
  /** Sprint 4.7: the consent the owner gave (2 allows issuing, voiding and credit notes) and the one asked for now. */
  consentVersion?: number | null;
  currentConsentVersion?: number | null;
}

/** What staff see when a customer, an order or a proposal needs Geek-Accounting and the business has not connected it (P2.3). */
export const CONNECT_FIRST = "Connect Geek-Accounting in Settings first.";

export async function importEarlierCustomers(accessToken: string): Promise<CateringResult<AccountingStatus>> {
  const response = await geekApi("/api/catering/business/accounting/earlier-customers", accessToken, { method: "POST" });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountingStatus };
}

export async function subscribeAccountingEvents(accessToken: string): Promise<CateringResult<AccountingStatus>> {
  const response = await geekApi("/api/catering/business/accounting/events", accessToken, { method: "POST" });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountingStatus };
}

export interface AccountGoTax {
  id: string;
  code: string | null;
  name: string;
  rate: number;
  isActive: boolean;
}

export async function listAccountingTaxes(accessToken: string): Promise<CateringResult<AccountGoTax[]>> {
  const response = await geekApi("/api/catering/business/accounting/taxes", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountGoTax[] };
}

export async function setAccountingTax(accessToken: string, taxId: string | null): Promise<CateringResult<AccountingStatus>> {
  const response = await geekApi("/api/catering/business/accounting/tax", accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taxId }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountingStatus };
}

/** Track P3: whether this business takes payments through Geek-POS, and whether its payment account is ready. */
export interface PaymentsStatus {
  configured: boolean;
  connected: boolean;
  merchantId: string | null;
  status: string | null;
  detail: string | null;
  ready: boolean;
}

export async function getPaymentsStatus(accessToken: string): Promise<CateringResult<PaymentsStatus>> {
  if (await sampleOn()) return { ok: true, value: { configured: false, connected: false, merchantId: null, status: null, detail: null, ready: false } };
  const response = await geekApi("/api/catering/payments", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as PaymentsStatus };
}

/** The next step to connect payments: where to send the admin (Geek-POS to approve, or PayPal), or null when ready. */
export async function connectPayments(accessToken: string, returnUrl: string): Promise<CateringResult<{ redirectUrl: string | null; status: PaymentsStatus }>> {
  const response = await geekApi("/api/catering/payments/connect", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ returnUrl }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { redirectUrl: string | null; status: PaymentsStatus } };
}

export async function refreshPayments(accessToken: string): Promise<CateringResult<PaymentsStatus>> {
  const response = await geekApi("/api/catering/payments/refresh", accessToken, { method: "POST" });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as PaymentsStatus };
}

export async function getAccountingStatus(accessToken: string): Promise<CateringResult<AccountingStatus>> {
  const response = await geekApi("/api/catering/business/accounting", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountingStatus };
}

/** Opens a connect request in Geek-Accounting for the signed-in admin; answers the page they approve it on. */
export async function startAccountingConnect(accessToken: string, returnUrl: string): Promise<CateringResult<{ approveUrl: string }>> {
  const response = await geekApi("/api/catering/business/accounting/connect", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ returnUrl }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as { approveUrl: string } };
}

/** After Geek-Accounting sends the admin back: GeekAPI reads the outcome from Geek-Accounting and records the granted workspace. */
export async function completeAccountingConnect(accessToken: string, requestId: string): Promise<CateringResult<AccountingStatus>> {
  const response = await geekApi("/api/catering/business/accounting/complete", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountingStatus };
}

export async function disconnectAccounting(accessToken: string): Promise<CateringResult<AccountingStatus>> {
  const response = await geekApi("/api/catering/business/accounting", accessToken, { method: "DELETE" });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as AccountingStatus };
}

/** Settings › Special menus (Sprint 5.8). Dates are local "YYYY-MM-DD"; times "HH:mm:ss". */
export interface SpecialMenuOverrides {
  opensAt?: string | null;
  closesAt?: string | null;
  leadHours?: number | null;
  capacityKind?: "orders" | "dollars" | null;
  capacityPerSlot?: number | null;
}

export interface SpecialMenu {
  id: string;
  locationId: string;
  name: string;
  slug: string;
  startsOn: string;
  endsOn: string;
  mode: "add" | "replace";
  itemIds: string[];
  overrides: SpecialMenuOverrides;
  version: number;
}

export interface SpecialMenuWrite {
  id: string | null;
  locationId: string;
  name: string;
  slug: string;
  startsOn: string;
  endsOn: string;
  mode: "add" | "replace";
  itemIds: string[];
  overrides: SpecialMenuOverrides | null;
}

export async function listSpecialMenus(accessToken: string, locationId: string): Promise<CateringResult<SpecialMenu[]>> {
  const response = await geekApi(`/api/catering/special-menus?locationId=${encodeURIComponent(locationId)}`, accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as SpecialMenu[] };
}

/** Creates (id null) or replaces a special menu; a replace sends its version as If-Match. */
export async function saveSpecialMenu(accessToken: string, menu: SpecialMenuWrite, version: number | null): Promise<CateringResult<SpecialMenu>> {
  const response = await geekApi("/api/catering/special-menus", accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...(version !== null ? { "If-Match": `"${version}"` } : {}) },
    body: JSON.stringify(menu),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as SpecialMenu };
}

export async function deleteSpecialMenu(accessToken: string, id: string): Promise<CateringResult<SpecialMenu>> {
  const response = await geekApi(`/api/catering/special-menus/${encodeURIComponent(id)}`, accessToken, { method: "DELETE" });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as SpecialMenu };
}
