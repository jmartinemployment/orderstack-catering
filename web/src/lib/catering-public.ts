import "server-only";
import { headers } from "next/headers";
import { GUEST_HOST_HEADER } from "@/lib/guest-host";
import { oauthConfig } from "@/lib/env";
import type { CateringDeliveryZone, CateringItem, CateringResult } from "@/lib/catering-api";
import type { CateringLine, DietaryNeed } from "@/lib/catering-jobs";
import type { LineChoice, LinePick } from "@/lib/choices";

export interface PublicProposal {
  proposalVersionId: string;
  versionNumber: number;
  status: string;
  refusal: string | null;
  guestCount: number;
  serviceStyle: string;
  venue: string;
  dietaryNotes: string | null;
  kitchenReadyAt: string;
  driverPickupAt: string;
  deliverByAt: string;
  serveEndAt: string;
  bookingVersion: number;
  lines: CateringLine[];
  /** Frozen on the version when it was sent (1.6). */
  money: ProposalMoney | null;
  terms: string | null;
  /** Sprint 2.5: the client note and the dietary needs; never the kitchen, driver or internal note. */
  clientNote?: string | null;
  dietaryNeeds?: DietaryNeed[] | null;
}

/** A sent proposal's money (1.6): food, delivery, tax at the frozen rate (null: no tax), total, and total per guest, in cents. */
export interface ProposalMoney {
  subtotalCents: number;
  deliveryFeeCents: number;
  taxRatePpm: number | null;
  taxCents: number;
  totalCents: number;
  perGuestCents: number;
}

export interface TenantBrand {
  displayName: string;
  logoUrl: string | null;
  accent: string | null;
  replyToEmail: string | null;
  footerText: string | null;
}

export interface GuestBusiness {
  businessId: string;
  brand: TenantBrand;
  locations: {
    id: string;
    name: string;
    timeZone: string | null;
    quoteReplyTime?: string | null;
    /** Sprint 5.1: the services guests can order online here, and the notice it needs in hours. */
    onlineStyles?: string[] | null;
    leadHours?: number | null;
  }[];
  /** False while the business cannot take online orders yet (P2.3); /quote is always open. Absent means open. */
  orderingOpen?: boolean;
  /** Sprint 5.6: the business takes cards at checkout. */
  cardPayments?: boolean;
}

/**
 * The guest host the proxy verified and set (P1.3). GeekAPI resolves the business from it alone; a page opened on the staff host or an
 * unknown host has none, or one GeekAPI does not know, and answers 404.
 */
async function guestHost(): Promise<string> {
  return (await headers()).get(GUEST_HOST_HEADER) ?? "";
}

async function call<T>(path: string, init?: RequestInit): Promise<CateringResult<T>> {
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}), "X-Catering-Host": await guestHost() },
    cache: "no-store",
  });
  const text = (await response.text()).trim();
  if (!response.ok) return { ok: false, status: response.status, detail: text.slice(0, 300) || `GeekAPI answered ${response.status}.` };
  return { ok: true, value: JSON.parse(text) as T };
}

function at(path: string, locationId: string | null | undefined): string {
  return locationId ? `${path}?locationId=${encodeURIComponent(locationId)}` : path;
}

export function publicBusiness() {
  return call<GuestBusiness>("/api/catering/public/business");
}

/** Sprint 5.8: through a special menu's link, only that menu's items. */
export function publicMenu(locationId?: string | null, menu?: string | null) {
  const path = at("/api/catering/public/menu", locationId);
  return call<CateringItem[]>(menu ? `${path}${path.includes("?") ? "&" : "?"}menu=${encodeURIComponent(menu)}` : path);
}

/** A special menu as guests see it (Sprint 5.8). Dates are local "YYYY-MM-DD"; dates reads "Sun Dec 20 to Thu Dec 31". */
export interface GuestSpecialMenu {
  name: string;
  slug: string;
  startsOn: string;
  endsOn: string;
  mode: "add" | "replace";
  itemIds: string[];
  dates: string;
}

export function publicSpecialMenus(locationId?: string | null) {
  return call<GuestSpecialMenu[]>(at("/api/catering/public/special-menus", locationId));
}

export function publicZones(locationId?: string | null) {
  return call<CateringDeliveryZone[]>(at("/api/catering/public/zones", locationId));
}

/** The guest's location: the business's only one, or the one chosen. Null with several and no valid choice. */
export function guestLocation(business: GuestBusiness, chosen: string | null | undefined): string | null {
  if (business.locations.length === 1) return business.locations[0].id;
  return business.locations.find((l) => l.id === chosen)?.id ?? null;
}

/** A guest order (1.4): no clocks and no zone; GeekAPI finds the zone from the ZIP and sets the clocks from the location's rules. */
export interface GuestOrderWrite {
  locationId: string;
  delivery: boolean;
  address: string | null;
  postalCode: string | null;
  deliverByAt: string;
  guestCount: number;
  lines: { cateringItemId: string; quantity: number | null; choices?: LinePick[] | null }[];
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  dietaryNotes: string | null;
  /** Sprint 5.8: the special menu's link the guest ordered from. */
  menu?: string | null;
}


/** A short quote request (1.5): contact, event date, approximate guests, a style or "not_sure", budget and message. No menu, no clock. */
export interface QuoteRequestWrite {
  locationId: string;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  company: string | null;
  eventDate: string | null;
  approximateGuests: number | null;
  serviceStyle: string | null;
  budget: string | null;
  message: string | null;
}

export function requestQuote(body: QuoteRequestWrite) {
  return call<{ id: string }>("/api/catering/public/quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function openProposal(token: string) {
  return call<PublicProposal>(`/api/catering/public/proposals/${encodeURIComponent(token)}`);
}

export function acceptProposal(token: string, bookingVersion: number) {
  return call<{ id: string }>(`/api/catering/public/proposals/${encodeURIComponent(token)}/accept`, {
    method: "POST",
    headers: { "If-Match": `"${bookingVersion}"` },
  });
}

/** One storefront slot (Sprint 5.2): its local start ("11:30"), the instant, and why it is closed. */
export interface GuestSlot {
  time: string;
  startsAt: string;
  open: boolean;
  reason: string | null;
  code: string | null;
  full: boolean;
}

/** A location's slots on one local day; closed is a blocked day's words; orderBy is the day's cut-off when one applies. */
export interface GuestSlotDay {
  locationId: string;
  date: string;
  slots: GuestSlot[];
  closed: string | null;
  orderBy: string | null;
  leadHours: number;
  slotMinutes: number;
}

export function publicSlots(locationId: string, date: string, delivery: boolean, orderCents: number, menu?: string | null) {
  const query = new URLSearchParams({ locationId, date, delivery: String(delivery), orderCents: String(Math.max(0, Math.round(orderCents))) });
  if (menu) query.set("menu", menu);
  return call<GuestSlotDay>(`/api/catering/public/slots?${query}`);
}

/** Checkout (Sprint 5.6): the order from steps 1 and 2 and step 3's fields. */
export interface CheckoutWrite {
  order: GuestOrderWrite;
  company: string | null;
  poNumber: string | null;
  costCenter: string | null;
  taxExemptRequested: boolean;
  driverNote: string | null;
  payment: "card" | "invoice";
  houseToken: string | null;
}

export interface CheckoutAnswer {
  outcome: "held" | "confirmed" | "waiting" | "full";
  orderId: string | null;
  token: string | null;
  number: string | null;
  totalCents: number;
  dueNowCents: number;
  holdExpiresAt: string | null;
  nextOpen: GuestSlot | null;
  nextStep: string;
  payment?: { sessionId: string; provider: string; providerOrderId: string | null; client: Record<string, string> } | null;
  refunded?: boolean;
}

/** A 409 answers with the same body: the slot filled first. */
async function answered(path: string, body: unknown): Promise<CateringResult<CheckoutAnswer> | { ok: false; status: 409; answer: CheckoutAnswer }> {
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "X-Catering-Host": await guestHost() },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = (await response.text()).trim();
  if (response.status === 409) return { ok: false, status: 409, answer: JSON.parse(text) as CheckoutAnswer };
  if (!response.ok) return { ok: false, status: response.status, detail: text.slice(0, 300) || `GeekAPI answered ${response.status}.` };
  return { ok: true, value: JSON.parse(text) as CheckoutAnswer };
}

export function checkout(body: CheckoutWrite) {
  return answered("/api/catering/public/checkout", body);
}

export function capturePayment(orderId: string, sessionId: string, token: string) {
  return answered(`/api/catering/public/checkout/${encodeURIComponent(orderId)}/capture`, { sessionId, token });
}

export interface GuestOrderLine {
  cateringItemId: string;
  name: string;
  quantity: number;
  followsGuests: boolean;
  unitPriceCents: number;
  choices: LineChoice[];
}

/** The guest's own view of an order (Sprint 5.6), by its link. */
export interface GuestOrderView {
  number: string;
  status: "held" | "confirmed" | "waiting" | "cancelled";
  nextStep: string;
  locationId: string;
  deliverByAt: string;
  timeZone: string | null;
  delivery: boolean;
  venue: string;
  guestCount: number;
  lines: GuestOrderLine[];
  totalCents: number;
  contactName: string | null;
  poNumber: string | null;
}

export function guestOrder(token: string) {
  return call<GuestOrderView>(`/api/catering/public/orders/${encodeURIComponent(token)}`);
}

export function requestHouseCode(email: string) {
  return call<{ message: string }>("/api/catering/public/house-account/code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export function verifyHouseCode(email: string, code: string) {
  return call<{ token: string; name: string }>("/api/catering/public/house-account/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code }),
  });
}
