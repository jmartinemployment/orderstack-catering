import "server-only";
import { cookies, headers } from "next/headers";
import { businessHeader } from "@/lib/active-business";
import { PORTAL_ALIAS_HEADER } from "@/lib/portal-alias";
import { readSession } from "@/lib/session";
import { oauthConfig } from "@/lib/env";
import type { CateringDeliveryZone, CateringItem, CateringResult } from "@/lib/catering-api";
import type { CateringLine, DietaryNeed } from "@/lib/catering-jobs";
import type { ChoiceGroup, LineChoice, LinePick } from "@/lib/choices";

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
 * Who these pages are for. A page opened from an emailed link carries the business the link named (the proxy set the host from ?c={slug});
 * otherwise the signed-in person's own business, sent as their token and the business they picked. GeekAPI verifies both and answers 404
 * for a business it does not know or a person who belongs to none.
 */
async function whose(): Promise<Record<string, string>> {
  const alias = (await headers()).get(PORTAL_ALIAS_HEADER);
  if (alias) return { "X-Catering-Portal-Alias": alias };
  const session = await readSession(await cookies());
  if (!session || session.demo) return {};
  return { Authorization: `Bearer ${session.accessToken}`, ...(await businessHeader(session.accessToken)) };
}

/** True when the person is signed in (a client, or staff looking at their own pages). */
export async function signedIn(): Promise<boolean> {
  return (await readSession(await cookies())) !== null;
}

async function call<T>(path: string, init?: RequestInit): Promise<CateringResult<T>> {
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}), ...(await whose()) },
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

/** Sprint 6.5: the page's states. Closed is an option's own state once another option on the link was accepted. */
export type ProposalState = "open" | "locked" | "accepted" | "superseded" | "expired" | "revoked" | "closed";

/** A line's choice groups the client may pick from (6.2). */
export interface LineGroups {
  lineId: string;
  groups: ChoiceGroup[];
}

/** The schedule before there is a job (6.9): the deposit due on acceptance and the balance. */
export interface SchedulePreview {
  totalCents: number;
  depositCents: number;
  balanceDueAt: string | null;
  balanceCents: number;
  depositPpm: number | null;
}

export interface ProposalOption {
  label: string;
  state: ProposalState;
  proposal: PublicProposal;
  groups: LineGroups[];
  schedule: SchedulePreview;
  houseGratuity: { label: string; ratePpm: number } | null;
  chosenByClient: boolean;
}

/** The acceptance record (6.3) and the deposit (6.9). */
export interface AcceptanceView {
  signerName: string;
  acceptedAt: string;
  versionNumber: number;
  offeredVersionId: string;
  acceptedVersionId: string;
  acceptedVersionNumber: number;
  chosenByClient: boolean;
  method: string;
  fulfillmentId: string | null;
  depositCents: number;
  depositPaidCents: number;
  confirmed: boolean;
  paymentFailed: boolean;
}

/** The proposal page (Sprint 6). */
export interface ProposalPage {
  state: ProposalState;
  linkId: string | null;
  leadId: string;
  bookingVersion: number;
  expiresAt: string | null;
  choicesLockAt: string | null;
  options: ProposalOption[];
  acceptance: AcceptanceView | null;
  clientName?: string | null;
  firstView?: boolean;
  preview?: boolean;
  timeZone?: string | null;
  clientEmail?: string | null;
}

export function openProposal(token: string) {
  return call<ProposalPage>(`/api/catering/public/proposals/${encodeURIComponent(token)}`);
}

/** What Accept sends (6.2, 6.3). */
export interface AcceptWrite {
  versionId: string;
  name: string;
  agreed: boolean;
  statedVersionNumber: number;
  picks: { optionalLineIds: string[]; choices: { lineId: string; picks: LinePick[] }[] } | null;
  gratuityPpm: number | null;
  ipAddress: string | null;
  userAgent: string | null;
}

/** Accept answers the accepted page; 409 answers the current page ("This proposal changed while you were reading it"). */
export async function acceptProposal(token: string, bookingVersion: number, body: AcceptWrite):
  Promise<CateringResult<ProposalPage> | { ok: false; status: 409; current: ProposalPage }> {
  const response = await fetch(new URL(`/api/catering/public/proposals/${encodeURIComponent(token)}/accept`, `${oauthConfig.geekApiUrl}/`), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "If-Match": `"${bookingVersion}"`, ...(await whose()) },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = (await response.text()).trim();
  if (response.status === 409) return { ok: false, status: 409, current: JSON.parse(text) as ProposalPage };
  if (!response.ok) return { ok: false, status: response.status, detail: text.slice(0, 300) || `GeekAPI answered ${response.status}.` };
  return { ok: true, value: JSON.parse(text) as ProposalPage };
}

/** The total as the client picks (6.2), by the rules Accept applies; problem says what is still to choose. */
export interface ProposalPrice {
  money: ProposalMoney;
  schedule: SchedulePreview;
  problem: string | null;
}

export function priceProposal(token: string, body: { versionId: string; picks: AcceptWrite["picks"]; gratuityPpm: number | null }) {
  return call<ProposalPrice>(`/api/catering/public/proposals/${encodeURIComponent(token)}/price`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Ask for a change (6.4). */
export function requestChange(token: string, body: { versionId: string | null; name: string; email: string; message: string }) {
  return call<{ message: string }>(`/api/catering/public/proposals/${encodeURIComponent(token)}/changes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export interface DepositStart {
  amountCents: number;
  payment: { sessionId: string; provider: string; providerOrderId: string | null; client: Record<string, string> };
}

/** The deposit due on acceptance (6.9), in the provider's hosted fields. */
export function startDeposit(token: string) {
  return call<DepositStart>(`/api/catering/public/proposals/${encodeURIComponent(token)}/deposit`, { method: "POST" });
}

export function captureDeposit(token: string, sessionId: string) {
  return call<ProposalPage | { message: string }>(`/api/catering/public/proposals/${encodeURIComponent(token)}/deposit/capture`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });
}

/** The PDF of an option's version (6.5), streamed from GeekAPI for this guest host. */
export async function proposalPdf(token: string, versionId: string): Promise<Response> {
  return fetch(new URL(`/api/catering/public/proposals/${encodeURIComponent(token)}/pdf?version=${encodeURIComponent(versionId)}`, `${oauthConfig.geekApiUrl}/`), {
    headers: { Accept: "application/pdf", ...(await whose()) },
    cache: "no-store",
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
    headers: { Accept: "application/json", "Content-Type": "application/json", ...(await whose()) },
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
