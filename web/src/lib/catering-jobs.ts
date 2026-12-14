import "server-only";
import type { LineChoice, LinePick } from "@/lib/choices";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import type { CateringResult } from "@/lib/catering-api";
import type { AcceptanceView, ProposalPage, ProposalState } from "@/lib/catering-public";
import { sampleJob, sampleJobList, sampleQuote, sampleQuotes } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";

export interface CateringLine {
  id: string;
  cateringItemId: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  quantity: number;
  unitPriceCents: number;
  /** Sprint 4.2: the Geek-Accounting tax and rate (percent) the line was saved with. */
  taxId?: string | null;
  taxRate?: number;
  /** Sprint 2.4: a per-person quantity that follows the guest count, the line's status, section and notes. */
  followsGuests?: boolean;
  status?: LineStatus;
  section?: string | null;
  clientNote?: string | null;
  kitchenNote?: string | null;
  /** Sprint 5.3: every choice group the item had, with what this line picked. */
  choices?: LineChoice[] | null;
}

/** Included lines are in the total; optional lines are offered and not in it; internal lines are the kitchen's only. */
export type LineStatus = "included" | "optional" | "internal";

/** A line as the line editor sends it. A null quantity on a per-person line follows the guest count; a price reprices it. */
export interface CateringLineWrite {
  cateringItemId: string;
  quantity: number | null;
  unitPriceCents?: number | null;
  status?: LineStatus;
  section?: string | null;
  clientNote?: string | null;
  kitchenNote?: string | null;
  /** Sprint 5.3: picks per group; null keeps a saved line's picks. */
  choices?: LinePick[] | null;
}

export interface CateringJobSummary {
  id: string;
  accountName: string | null;
  contactName: string | null;
  channel: string;
  serviceStyle: string;
  guestCount: number;
  venue: string;
  status: string;
  revision: number;
  deliverByAt: string;
  version: number;
  locationId: string;
  /** Sprint 2.7: total, balance after payments, past due (owed after deliver-by), and when the job was made. */
  totalCents?: number;
  balanceCents?: number;
  pastDue?: boolean;
  createdAt?: string;
}

/** One allergen or dietary need (Sprint 2.5): how many guests, what they need, and the allergen when it is one. */
export interface DietaryNeed {
  guests: number;
  need: string;
  allergen: string | null;
}

/** Notes by destination (Sprint 2.5). The kitchen note is dietaryNotes. Internal prints nowhere. */
export interface EventNotes {
  client: string | null;
  driver: string | null;
  internal: string | null;
  dietaryNeeds: DietaryNeed[];
}

/** Sprint 5.6 and 5.7: a storefront order's hold, whether it waits for staff, its guest link and what the guest gave at checkout. */
export interface StorefrontFacts {
  awaitingAcceptance: boolean;
  holdExpiresAt: string | null;
  guestToken: string | null;
  poNumber: string | null;
  costCenter: string | null;
  taxExemptRequested: boolean;
}

export interface CateringJob extends CateringJobSummary {
  /** Sprint 5.6: set on storefront orders only. */
  storefront?: StorefrontFacts | null;
  /** Sprint 8.4: the party room the job holds. */
  roomId?: string | null;
  roomName?: string | null;
  /** The job's Geek-Accounting customer (cus_...) and contact (cont_...), P2.3. */
  customerId: string | null;
  contactId: string | null;
  locationId: string;
  dietaryNotes: string | null;
  kitchenReadyAt: string;
  driverPickupAt: string;
  serveEndAt: string;
  lines: CateringLine[];
  deliveryZoneId: string | null;
  deliveryZoneName: string | null;
  deliveryFeeCents: number;
  eventNotes?: EventNotes | null;
  /** Sprint 4.1: the service charge, gratuity, discount and fees. */
  charges?: Charges | null;
  /** Sprint 3.5: the booking, this part's name, every part on the booking (this one too), and whether the client sees part subtotals. */
  bookingId?: string | null;
  partName?: string | null;
  parts?: CateringPart[] | null;
  showPartSubtotals?: boolean;
}

/** A job's charges (Sprint 4.1). Rates are parts per million (25% is 250000). */
export interface Charges {
  serviceCharge?: { label: string; ratePpm: number; taxable: boolean } | null;
  gratuity?: { label: string; ratePpm: number; taxable: boolean; separatelyStated: boolean; paidToStaff: boolean } | null;
  discount?: { label: string; ratePpm?: number | null; amountCents?: number | null } | null;
  fees?: { label: string; amountCents: number; taxable: boolean }[] | null;
}

/** One part of a booking (Sprint 3.5). */
export interface CateringPart {
  id: string;
  partName: string | null;
  deliverByAt: string;
  status: string;
  revision: number;
}

/** The whole booking's money (Sprint 3.5). A cancelled part counts nothing. */
export interface CateringBookingMoney {
  bookingId: string;
  parts: { id: string; partName: string | null; status: string; totalCents: number }[];
  totalCents: number;
  appliedCents: number;
  balanceCents: number;
  showPartSubtotals: boolean;
}

export interface CateringQuoteSummary {
  id: string;
  accountName: string | null;
  contactName: string | null;
  versionNumber: number;
  /** Null on a short quote request until staff fill the draft in (1.5). */
  guestCount: number | null;
  venue: string | null;
  deliverByAt: string | null;
  version: number;
  locationId: string;
  /** The event date the guest asked for on /quote (1.5), "2027-03-04"; null for a quote staff started. */
  eventDate?: string | null;
  /** Sprint 7.2: the stage and since when, the client's total (null while incomplete), the newest activity and the follow-up day. */
  stage?: QuoteStage;
  stageSince?: string | null;
  valueCents?: number | null;
  lastActivityAt?: string | null;
  followUpOn?: string | null;
  lostReason?: string | null;
  source?: string | null;
}

/** Sprint 7.1 (Reference: Quote stage). Sent, Viewed and Accepted are set by the system; Lost needs a reason. */
export type QuoteStage = "new" | "contacted" | "sent" | "viewed" | "accepted" | "confirmed" | "lost";

/** Where a quote stands (7.1, 7.4): stage and since when, staff's marks, the follow-up day, and the client's earlier jobs. */
export interface QuotePipeline {
  stage: QuoteStage;
  stageSince: string;
  contactedAt: string | null;
  lostAt: string | null;
  lostReason: string | null;
  followUpOn: string | null;
  bookedBefore: number;
  lastBookedAt: string | null;
}

/** Settings › Lists (7.1, 7.7). */
export interface QuoteLists {
  lostReasons: string[];
  leadSources: string[];
  followUpUnopenedDays: number;
  followUpUnansweredDays: number;
}

/** A staff member of the business, as last seen signing in (7.5). */
export interface Person {
  userId: string;
  name: string;
  email: string | null;
}

export type TaskSubject = "quote" | "job" | "account";

/** A task on a quote, a job or an account (7.5). */
export interface CateringTask {
  id: string;
  subjectKind: TaskSubject;
  subjectId: string;
  subjectName: string | null;
  title: string;
  dueOn: string;
  ownerId: string;
  ownerName: string;
  createdBy: string;
  createdAt: string;
  doneAt: string | null;
}

/** The guest's answers on a short quote request (1.5), exactly as given. serviceStyle is "not_sure" when the guest did not know. */
export interface CateringQuoteRequest {
  eventDate: string | null;
  approximateGuests: number | null;
  serviceStyle: string | null;
  budget: string | null;
  message: string | null;
}

export interface CateringQuote {
  id: string;
  bookingId: string;
  locationId: string;
  fulfillmentId: string | null;
  accountName: string | null;
  contactName: string | null;
  source: string | null;
  notes: string | null;
  request?: CateringQuoteRequest | null;
  /** The quote's Geek-Accounting customer and contact; null while it is still a lead (P2.3). */
  customerId?: string | null;
  contactId?: string | null;
  /** What the person asking gave, kept only until the customer is created in Geek-Accounting. */
  requester?: { name: string | null; email: string | null; phone: string | null; company: string | null } | null;
  /** A short quote request's draft leaves what the guest did not say null until staff fill it in (1.5). */
  current: {
    id: string;
    versionNumber: number;
    guestCount: number | null;
    serviceStyle: string | null;
    venue: string | null;
    dietaryNotes: string | null;
    kitchenReadyAt: string | null;
    driverPickupAt: string | null;
    deliverByAt: string | null;
    serveEndAt: string | null;
    status: string;
    version: number;
    lines: CateringLine[];
    eventNotes?: EventNotes | null;
  };
  /** Sprint 6: versions, the newest link, activity, open change requests and the acceptance. */
  proposal?: QuoteProposalFacts | null;
  /** Sprint 7: the stage, follow-up and the client's earlier jobs. */
  pipeline?: QuotePipeline | null;
  /** When the request or quote came in (7.4). */
  receivedAt?: string | null;
}

/** Sprint 6.6: a version on the Versions tab. */
export interface QuoteVersion {
  id: string;
  number: number;
  status: string;
  createdAt: string;
  sentAt: string | null;
  chosenByClient: boolean;
  totalCents: number | null;
  /** Sprint 7.4: the first open of a link offering it, whether the client accepted it, and what changed from the version before. */
  viewedAt?: string | null;
  accepted?: boolean;
  changes?: string[] | null;
}

export interface QuoteActivity {
  kind: "sent" | "emailed" | "viewed" | "change_requested" | "accepted";
  at: string;
  text: string;
}

export interface QuoteLinkInfo {
  linkId: string;
  versionNumbers: number[];
  state: ProposalState;
  createdAt: string;
  expiresAt: string | null;
  viewedAt: string | null;
  emailedTo: string | null;
  emailedAt: string | null;
}

export interface ChangeRequest {
  id: string;
  leadId: string;
  name: string;
  email: string;
  body: string;
  versionNumber: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface QuoteProposalFacts {
  versions: QuoteVersion[];
  link: QuoteLinkInfo | null;
  activity: QuoteActivity[];
  openChanges: ChangeRequest[];
  acceptance: AcceptanceView | null;
  choicesLockAt: string | null;
}

export interface CateringEventWrite {
  locationId: string;
  /** An existing Geek-Accounting customer and contact; when absent, accountName and the contact fields describe a new one. */
  customerId?: string | null;
  contactId?: string | null;
  accountName: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  source: string | null;
  notes: string | null;
  serviceStyle: string;
  guestCount: number;
  venue: string;
  dietaryNotes: string | null;
  kitchenReadyAt: string;
  driverPickupAt: string;
  deliverByAt: string;
  serveEndAt: string;
  lines: CateringLineWrite[];
  deliveryZoneId: string | null;
  eventNotes: EventNotes;
  /** Sprint 2.6: why a phone order continues past its warnings; kept with revision 1. */
  overrideReason?: string | null;
}

async function readDetail(response: Response): Promise<string> {
  const text = (await response.text()).trim();
  if (!text) return `GeekAPI answered ${response.status}.`;
  return text.slice(0, 300);
}

async function call<T>(accessToken: string, path: string, init?: RequestInit): Promise<CateringResult<T>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "The demo book is not saved." };
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(await businessHeader(accessToken)),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as T };
}

export async function listJobs(accessToken: string, status?: string, channel?: string, q?: string) {
  if (await sampleOn()) {
    const term = q?.toLowerCase();
    const rows = sampleJobList(status, channel).filter((job) =>
      !term || [job.accountName, job.contactName, job.venue].some((v) => v?.toLowerCase().includes(term)) || job.id.startsWith(term));
    return { ok: true as const, value: rows };
  }
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  if (channel) query.set("channel", channel);
  const suffix = query.toString();
  const path = suffix ? `/api/catering/jobs?${suffix}` : "/api/catering/jobs";
  return call<CateringJobSummary[]>(accessToken, path);
}

/** A location's day against its caps (Sprint 2.6). */
export interface CateringCapacity {
  locationId: string;
  date: string;
  guests: number;
  guestCap: number | null;
  jobs: number;
  jobCap: number | null;
}

/** Guests and jobs due on the location's local day (yyyy-mm-dd), against its caps. */
export async function getCapacity(accessToken: string, locationId: string, date: string): Promise<CateringResult<CateringCapacity>> {
  if (await sampleOn()) {
    const due = sampleJobList().filter((job) => job.locationId === locationId && job.status !== "cancelled" && job.deliverByAt.slice(0, 10) === date);
    return { ok: true, value: { locationId, date, guests: due.reduce((sum, job) => sum + job.guestCount, 0), guestCap: 250, jobs: due.length, jobCap: 12 } };
  }
  return call<CateringCapacity>(accessToken, `/api/catering/capacity?locationId=${encodeURIComponent(locationId)}&date=${encodeURIComponent(date)}`);
}

/** A customer's most recent order and their order count, for "Reorder" (Sprint 2.6). 404 when they have none. */
export async function getLastOrder(accessToken: string, customerId: string): Promise<CateringResult<{ job: CateringJob; jobCount: number }>> {
  if (await sampleOn()) {
    const mine = sampleJobList()
      .map((summary) => sampleJob(summary.id))
      .flatMap((found) => (found.ok && found.value.customerId === customerId && found.value.status !== "cancelled" ? [found.value] : []))
      .sort((a, b) => b.deliverByAt.localeCompare(a.deliverByAt));
    return mine[0] ? { ok: true, value: { job: mine[0], jobCount: mine.length } } : { ok: false, status: 404, detail: "This customer has no earlier order." };
  }
  return call<{ job: CateringJob; jobCount: number }>(accessToken, `/api/catering/customers/${encodeURIComponent(customerId)}/last-order`);
}

export async function getJob(accessToken: string, id: string) {
  if (await sampleOn()) return sampleJob(id);
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}`);
}

export function createJob(accessToken: string, body: CateringEventWrite) {
  return call<CateringJob>(accessToken, "/api/catering/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function updateJob(
  accessToken: string,
  id: string,
  version: number,
  body: Omit<CateringEventWrite, "locationId" | "customerId" | "contactId" | "accountName" | "contactName" | "contactEmail" | "contactPhone" | "source" | "notes" | "lines" | "deliveryZoneId" | "eventNotes"> & {
    status: string;
    /** Sprint 3.3: the Menu tab's lines; absent keeps them. */
    lines?: CateringLineWrite[];
    /** Absent keeps the notes (the Menu tab has none). */
    eventNotes?: EventNotes;
    /** Sprint 4.1: absent keeps the charges. */
    charges?: Charges;
    /** Sprint 8.4: why the save continues past a party room's warnings. */
    overrideReason?: string | null;
  },
) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify(body),
  });
}

/** One field a revision changed (Sprint 3.1). Clock values are UTC ISO-8601. */
export interface FieldChange {
  field: string;
  label: string;
  from: string | null;
  to: string | null;
}

/** A revision as History lists it: who saved it, when, and what changed. */
export interface RevisionEntry {
  revision: number;
  summary: string;
  createdAt: string;
  authorId: string | null;
  authorName: string | null;
  changes: FieldChange[];
}

export async function getJobHistory(accessToken: string, id: string): Promise<CateringResult<RevisionEntry[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<RevisionEntry[]>(accessToken, `/api/catering/jobs/${id}/history`);
}

/** "Add a part" (Sprint 3.5): the next fulfillment on the booking, with its own clocks (UTC ISO). */
export function addPart(accessToken: string, id: string, body: {
  partName: string;
  currentPartName: string | null;
  kitchenReadyAt: string;
  driverPickupAt: string;
  deliverByAt: string;
  serveEndAt: string;
}) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}/parts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function getBookingMoney(accessToken: string, bookingId: string): Promise<CateringResult<CateringBookingMoney>> {
  if (await sampleOn()) return { ok: false, status: 404, detail: "The demo book has no bookings with parts." };
  return call<CateringBookingMoney>(accessToken, `/api/catering/bookings/${bookingId}/money`);
}

export function updateBooking(accessToken: string, bookingId: string, showPartSubtotals: boolean) {
  return call<CateringBookingMoney>(accessToken, `/api/catering/bookings/${bookingId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ showPartSubtotals }),
  });
}

/** One row of Today's "Needs action" queue (Sprint 3.7). */
export interface ActionRow {
  kind: "confirm" | "overdue" | "collect" | "installment_due" | "installment_past_due" | "dispute" | "accept_order" | "proposal_accepted"
    | "change_requested" | "follow_up"
    /** Sprint 9.1 and 9.7: changed after the kitchen sheet was printed; a delivery with no driver; no labels for the revision. */
    | "reprint" | "no_driver" | "no_labels";
  jobId: string;
  locationId: string;
  clientName: string | null;
  guestCount: number;
  dueAt: string;
  status: string;
  version: number;
  balanceCents: number;
  /** Sprint 4.8: the installment's label on an installment row. */
  installment?: string | null;
  /** Track P3.4: a dispute's reason, in the provider's words. */
  note?: string | null;
}

/** Today's queue for a location (or all), by due time. In the demo book it is derived from the sample jobs. */
export async function getActionQueue(accessToken: string, locationId?: string): Promise<CateringResult<ActionRow[]>> {
  if (await sampleOn()) {
    const now = Date.now();
    const rows: ActionRow[] = sampleJobList()
      .filter((job) => !locationId || job.locationId === locationId)
      .flatMap((job): ActionRow[] => {
        const late = Date.parse(job.deliverByAt) < now && ["confirmed", "in_production", "out_for_delivery"].includes(job.status);
        const kind = job.status === "draft" ? "confirm" : late ? "overdue" : null;
        return kind ? [{ kind, jobId: job.id, locationId: job.locationId, clientName: job.accountName ?? job.contactName, guestCount: job.guestCount,
          dueAt: job.deliverByAt, status: job.status, version: job.version, balanceCents: 0 }] : [];
      })
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    return { ok: true, value: rows };
  }
  return call<ActionRow[]>(accessToken, locationId ? `/api/catering/action-queue?locationId=${encodeURIComponent(locationId)}` : "/api/catering/action-queue");
}

/** The status stepper's next step (Sprint 3.2). */
export function moveJobTo(accessToken: string, id: string, version: number, status: string) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}/production`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify({ status }),
  });
}

/** Sprint 5.7: accept a storefront order waiting over the auto-accept limit. */
export function acceptStorefrontOrder(accessToken: string, id: string, version: number) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}/accept`, { method: "POST", headers: { "If-Match": `"${version}"` } });
}

/** Sprint 5.7: decline it with a reason the guest is emailed; any payment is refunded. */
export function declineStorefrontOrder(accessToken: string, id: string, version: number, reason: string) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}/decline`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify({ reason }),
  });
}

/** Cancel with a reason (Sprint 3.2). */
export function cancelJob(accessToken: string, id: string, version: number, reason: string) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${id}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify({ reason }),
  });
}

export async function listQuotes(accessToken: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleQuotes() };
  return call<CateringQuoteSummary[]>(accessToken, "/api/catering/quotes");
}

export async function getQuote(accessToken: string, id: string) {
  if (await sampleOn()) return sampleQuote(id);
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}`);
}

/** Sprint 7.6: a lead staff enter with the request's fields and where it came from; it saves the lead and its empty draft. */
export interface LeadWrite {
  locationId: string;
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  company: string | null;
  eventDate: string | null;
  approximateGuests: number | null;
  serviceStyle: string | null;
  budget: string | null;
  message: string | null;
  source: string | null;
}

export function createLeadQuote(accessToken: string, body: LeadWrite) {
  return call<CateringQuote>(accessToken, "/api/catering/quotes/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function reviseQuote(accessToken: string, id: string, version: number, body: CateringEventWrite) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/versions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify(body),
  });
}

/** Sprint 6.5, 6.6, 6.10: send version N, or two or three versions together, with the link's last day and the day choices close. */
export interface SendOffer {
  versionIds?: string[] | null;
  expiresOn?: string | null;
  choicesLockOn?: string | null;
}

export function sendQuote(accessToken: string, id: string, offer: SendOffer = {}) {
  return call<{ token: string; proposalVersionId: string; versionNumber: number; versionNumbers: number[]; expiresAt: string | null; emailedTo: string | null }>(
    accessToken, `/api/catering/quotes/${id}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(offer),
    });
}

/** Sprint 6.7: the client's page for the draft, or the versions to offer together, never recorded. */
export function previewQuote(accessToken: string, id: string, versionIds: string[] = []) {
  const query = versionIds.map((v) => `versions=${encodeURIComponent(v)}`).join("&");
  return call<ProposalPage>(accessToken, `/api/catering/quotes/${id}/preview${query ? `?${query}` : ""}`);
}

export function confirmQuote(accessToken: string, id: string, version: number) {
  return call<CateringJob>(accessToken, `/api/catering/quotes/${id}/confirm`, {
    method: "POST",
    headers: { "If-Match": `"${version}"` },
  });
}

export function utcStamp(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  return `${value}:00.000Z`;
}

export function stampInput(value: string): string {
  return value.slice(0, 16);
}

// ---- Sprint 7: the quote pipeline and tasks ----------------------------------------------------------------------------------------

const json = { "Content-Type": "application/json" };

/** Lost reasons, lead sources and follow-up days (Settings › Lists). The demo book uses the starting lists. */
export async function getQuoteLists(accessToken: string): Promise<CateringResult<QuoteLists>> {
  if (await sampleOn()) {
    return {
      ok: true,
      value: {
        lostReasons: ["Price", "Date not available", "Chose another caterer", "Event cancelled", "No reply"],
        leadSources: ["Website", "Phone", "Email", "Referral", "Repeat client", "Walk-in"],
        followUpUnopenedDays: 3,
        followUpUnansweredDays: 2,
      },
    };
  }
  return call<QuoteLists>(accessToken, "/api/catering/quotes/lists");
}

/** Saves Settings › Lists (admins). */
export function saveQuoteLists(accessToken: string, body: Partial<QuoteLists>) {
  return call<QuoteLists>(accessToken, "/api/catering/quotes/lists", { method: "PUT", headers: json, body: JSON.stringify(body) });
}

export function markQuoteContacted(accessToken: string, id: string, name: string | null) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/contacted`, { method: "POST", headers: json, body: JSON.stringify({ name }) });
}

export function markQuoteLost(accessToken: string, id: string, reason: string, note: string | null, name: string | null) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/lost`, { method: "POST", headers: json, body: JSON.stringify({ reason, note, name }) });
}

export function reopenQuote(accessToken: string, id: string, name: string | null) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/reopen`, { method: "POST", headers: json, body: JSON.stringify({ name }) });
}

/** The follow-up day ("2026-12-16"), or null to clear it. */
export function setQuoteFollowUp(accessToken: string, id: string, on: string | null) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/follow-up`, { method: "PUT", headers: json, body: JSON.stringify({ on }) });
}

export function logQuoteActivity(accessToken: string, id: string, kind: "follow_up" | "call" | "note", body: string | null, name: string | null) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/activity`, { method: "POST", headers: json, body: JSON.stringify({ kind, body, name }) });
}

export function duplicateQuote(accessToken: string, id: string) {
  return call<CateringQuote>(accessToken, `/api/catering/quotes/${id}/duplicate`, { method: "POST" });
}

/** Records the signed-in person so others can give them a task by name (7.5). */
export function seeMe(accessToken: string, name: string | null, email: string | null) {
  return call<Person>(accessToken, "/api/catering/people/me", { method: "PUT", headers: json, body: JSON.stringify({ name, email }) });
}

export async function listPeople(accessToken: string): Promise<CateringResult<Person[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<Person[]>(accessToken, "/api/catering/people");
}

export async function listTasks(accessToken: string, subjectKind: TaskSubject, subjectId: string): Promise<CateringResult<CateringTask[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<CateringTask[]>(accessToken, `/api/catering/tasks?subjectKind=${subjectKind}&subjectId=${encodeURIComponent(subjectId)}`);
}

/** My tasks (7.5): the signed-in person's own, due on or before the day (their location's today). */
export async function myTasks(accessToken: string, through: string): Promise<CateringResult<CateringTask[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<CateringTask[]>(accessToken, `/api/catering/tasks/mine?through=${encodeURIComponent(through)}`);
}

export function addTask(accessToken: string, body: { subjectKind: TaskSubject; subjectId: string; title: string; dueOn: string; ownerId: string | null; name: string | null }) {
  return call<CateringTask>(accessToken, "/api/catering/tasks", { method: "POST", headers: json, body: JSON.stringify(body) });
}

export function setTaskDone(accessToken: string, id: string, done: boolean) {
  return call<CateringTask>(accessToken, `/api/catering/tasks/${id}/done`, { method: "PUT", headers: json, body: JSON.stringify({ done }) });
}

// ---- Sprint 8: calendar, rooms, and papers ------------------------------------------------------------------------------------------

/** A job as the calendar draws it: its card, its kitchen-ready to serve-end span on the Day view, and its room. Times are UTC. */
export interface CalendarJob {
  id: string;
  locationId: string;
  accountName: string | null;
  contactName: string | null;
  channel: string;
  serviceStyle: string;
  guestCount: number;
  venue: string;
  status: string;
  revision: number;
  kitchenReadyAt: string;
  deliverByAt: string;
  serveEndAt: string;
  roomId: string | null;
  roomName: string | null;
}

/** An open quote's hold on its event day, drawn as an outline. Holds never count toward a day's totals. */
export interface CalendarHold {
  leadId: string;
  accountName: string | null;
  contactName: string | null;
  guestCount: number | null;
  date: string;
  deliverByAt: string | null;
  stage: string;
}

/** A day header: jobs and guests against the caps (cancelled jobs aside), and the blocked day's reason. */
export interface CalendarDay {
  date: string;
  jobs: number;
  guests: number;
  jobCap: number | null;
  guestCap: number | null;
  blockedReason: string | null;
  blockedCloseOnline: boolean;
}

export interface Room {
  id: string;
  locationId: string;
  name: string;
  capacity: number;
  active: boolean;
}

export interface CateringCalendar {
  locationId: string;
  timeZone: string;
  from: string;
  to: string;
  days: CalendarDay[];
  jobs: CalendarJob[];
  holds: CalendarHold[];
  rooms: Room[];
}

export async function getCalendar(accessToken: string, locationId: string, from: string, to: string): Promise<CateringResult<CateringCalendar>> {
  if (await sampleOn()) {
    return { ok: true, value: { locationId, timeZone: "America/New_York", from, to, days: [], jobs: [], holds: [], rooms: [] } };
  }
  return call<CateringCalendar>(accessToken, `/api/catering/calendar?locationId=${encodeURIComponent(locationId)}&from=${from}&to=${to}`);
}

export async function listRooms(accessToken: string, locationId?: string): Promise<CateringResult<Room[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<Room[]>(accessToken, locationId ? `/api/catering/rooms?locationId=${encodeURIComponent(locationId)}` : "/api/catering/rooms");
}

export function saveRoom(accessToken: string, id: string | null, body: { locationId: string; name: string; capacity: number; active: boolean }) {
  return call<Room>(accessToken, id ? `/api/catering/rooms/${id}` : "/api/catering/rooms", {
    method: id ? "PUT" : "POST",
    headers: json,
    body: JSON.stringify(body),
  });
}

/** A room as the picker shows it for one job: available, held (by a job not yet confirmed) or taken, and by whom. */
export interface RoomChoice {
  id: string;
  name: string;
  capacity: number;
  active: boolean;
  state: "available" | "held" | "taken";
  otherJobId: string | null;
  otherJob: string | null;
  overCapacity: boolean;
}

export async function roomChoices(accessToken: string, jobId: string): Promise<CateringResult<RoomChoice[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<RoomChoice[]>(accessToken, `/api/catering/jobs/${jobId}/rooms`);
}

export function setJobRoom(accessToken: string, jobId: string, version: number, roomId: string | null, overrideReason: string | null) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${jobId}/room`, {
    method: "PUT",
    headers: { ...json, "If-Match": `"${version}"` },
    body: JSON.stringify({ roomId, overrideReason }),
  });
}

/** `quantity` of `name` for every `perGuests` guests, rounded up. */
export interface PackDefault {
  name: string;
  quantity: number;
  perGuests: number;
}

export interface PackDefaults {
  styles: Record<string, PackDefault[]>;
}

export async function getPackDefaults(accessToken: string): Promise<CateringResult<PackDefaults>> {
  if (await sampleOn()) return { ok: true, value: { styles: {} } };
  return call<PackDefaults>(accessToken, "/api/catering/pack-defaults");
}

export function savePackDefaults(accessToken: string, body: PackDefaults) {
  return call<PackDefaults>(accessToken, "/api/catering/pack-defaults", { method: "PUT", headers: json, body: JSON.stringify(body) });
}

export function saveItemEquipment(accessToken: string, itemId: string, equipment: { name: string; quantity: number; perUnits: number }[]) {
  return call<{ name: string; quantity: number; perUnits: number }[]>(accessToken, `/api/catering/items/${itemId}/equipment`, {
    method: "PUT",
    headers: json,
    body: JSON.stringify({ equipment }),
  });
}

/** The staff papers a day or a selection prints as one PDF (Sprint 8.7), and each paper's name. */
export const PAPER_KINDS: readonly (readonly [string, string])[] = [
  ["beo_kitchen", "Kitchen sheets"],
  ["beo_foh", "Front of house sheets"],
  ["beo_driver", "Driver sheets"],
  ["pack_list", "Pack lists"],
  ["buffet_cards", "Buffet cards"],
  ["dish_labels", "Dish labels"],
  ["label", "Prep labels"],
];

/** A paper's name on the Papers tab. */
export function paperName(kind: string): string {
  return {
    beo_kitchen: "Kitchen sheet",
    beo_foh: "Front of house sheet",
    beo_driver: "Driver sheet",
    invoice: "Invoice",
    pack_list: "Pack list",
    buffet_cards: "Buffet cards",
    dish_labels: "Dish labels",
    label: "Prep labels",
    proposal: "Proposal",
    acceptance: "Accepted proposal",
  }[kind] ?? kind.replaceAll("_", " ");
}

// ---- Sprint 10: repeat business and reports ---------------------------------------------------------------------------------------

/** An account's numbers on /accounts: jobs and spend in 12 months, the last order's local day and the days since. */
export interface AccountStats {
  customerId: string;
  jobs12: number;
  spend12Cents: number;
  lastOrderOn: string | null;
  daysSince: number | null;
}

export async function accountStats(accessToken: string): Promise<CateringResult<AccountStats[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<AccountStats[]>(accessToken, "/api/catering/accounts/stats");
}

export async function customerJobs(accessToken: string, customerId: string): Promise<CateringResult<CateringJobSummary[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<CateringJobSummary[]>(accessToken, `/api/catering/customers/${encodeURIComponent(customerId)}/jobs`);
}

/** Reorder: the job copied to a new deliver-by as a new job at revision 1. */
export function reorderJob(accessToken: string, jobId: string, deliverByAt: string, overrideReason: string | null) {
  return call<CateringJob>(accessToken, `/api/catering/jobs/${jobId}/reorder`, { method: "POST", headers: json, body: JSON.stringify({ deliverByAt, overrideReason }) });
}

export interface StandingOrder {
  id: string;
  locationId: string;
  customerId: string;
  contactId: string | null;
  name: string;
  weekdays: string[];
  localTime: string;
  generateDaysAhead: number;
  startsOn: string;
  endsOn: string | null;
  active: boolean;
  nextOn: string | null;
  lastGeneratedOn: string | null;
  guestCount: number;
  serviceStyle: string;
  venue: string;
  lineCount: number;
}

export interface StandingOrderWrite {
  fromJobId?: string | null;
  name: string;
  weekdays: string[];
  localTime: string;
  generateDaysAhead: number;
  startsOn: string;
  endsOn: string | null;
  active: boolean;
}

export async function listStandingOrders(accessToken: string, customerId: string): Promise<CateringResult<StandingOrder[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return call<StandingOrder[]>(accessToken, `/api/catering/customers/${encodeURIComponent(customerId)}/standing-orders`);
}

export function saveStandingOrder(accessToken: string, id: string | null, body: StandingOrderWrite) {
  return call<StandingOrder>(accessToken, id ? `/api/catering/standing-orders/${id}` : "/api/catering/standing-orders", {
    method: id ? "PUT" : "POST",
    headers: json,
    body: JSON.stringify(body),
  });
}

export type ReportKind = "sales" | "pipeline" | "due" | "items" | "accounts" | "margin";
export type ReportFormat = "money" | "count" | "percent" | "text" | "date";

export interface Report {
  kind: ReportKind;
  from: string;
  to: string;
  headlines: { label: string; value: number; format: ReportFormat }[];
  chart: { title: string; format: ReportFormat; points: { label: string; value: number }[] } | null;
  tables: { title: string; columns: { key: string; label: string; format: ReportFormat }[]; rows: Record<string, string | null>[] }[];
}

export async function getReport(
  accessToken: string,
  kind: ReportKind,
  from: string,
  to: string,
  locationId: string | null,
  group: "day" | "week" | "month",
): Promise<CateringResult<Report>> {
  if (await sampleOn()) return { ok: true, value: { kind, from, to, headlines: [], chart: null, tables: [] } };
  const query = new URLSearchParams({ from, to, group });
  if (locationId) query.set("locationId", locationId);
  return call<Report>(accessToken, `/api/catering/reports/${kind}?${query}`);
}
