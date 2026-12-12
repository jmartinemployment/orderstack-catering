import "server-only";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import type { CateringResult } from "@/lib/catering-api";
import { sampleCustomer, sampleCustomers, sampleJobDocuments, sampleMoney, sampleProposalDocuments } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";

/** What catering alone keeps about a Geek-Accounting customer (P2.3). */
export interface CateringCustomerSettings {
  taxExempt: boolean;
  taxCertificate: string | null;
  taxCertificateExpiresOn: string | null;
  poRequired: boolean;
  costCenterRequired: boolean;
  payLater: boolean;
  defaultDeliveryNotes: string | null;
}

export interface CateringCustomerContact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isPrimary: boolean;
  isBillTo: boolean;
  /** What the person does for this customer; one person can belong to several customers (Sprint 2.2). */
  role?: string | null;
}

/** A Geek-Accounting customer (cus_...): name, terms and contacts from Geek-Accounting, settings from catering. */
export interface CateringCustomer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  terms: string | null;
  creditLimitCents: number | null;
  archived: boolean;
  settings: CateringCustomerSettings;
  contacts: CateringCustomerContact[];
}

/** An invoice GeekAPI created in Geek-Accounting for one job revision. */
export interface CateringBooksDocument {
  id: string;
  revision: number;
  kind: string;
  accountGoId: string;
  accountGoNumber: string | null;
  createdAt: string;
}

export interface CateringJobBooks {
  connected: boolean;
  accountGoCustomerId: string | null;
  documents: CateringBooksDocument[];
  /** The event-fed copy of each invoice's status and balance in Geek-Accounting (P2.2), newest revision first. */
  invoices?: CateringBooksInvoice[] | null;
}

export interface CateringBooksInvoice {
  invoiceId: string;
  number: string | null;
  status: string;
  totalCents: number;
  balanceCents: number;
  updatedAt: string;
}

export interface CateringPayment {
  id: string;
  amountCents: number;
  purpose: string;
  voidedAt: string | null;
  voidReason: string | null;
  /** The payment's receipt in Geek-Accounting, credited to the customer's advances (P2.4); null until it is sent. */
  accountGoReceiptId?: string | null;
  /** How much of that receipt is not applied to an invoice yet. */
  accountGoUnappliedCents?: number | null;
  /** Track P3.5: taken by card or PayPal through Geek-POS; Paid (settling) until its Geek-Accounting receipt arrives. */
  posPaymentId?: string | null;
  methodSummary?: string | null;
  /** Track P3.6: refunded since; the payment counts for its amount less this. */
  refundedCents?: number;
}

/** A Geek-POS checkout for PayPal's hosted card fields (P3.7): the order to approve, and PayPal's public values. */
export interface PosCheckout {
  sessionId: string;
  provider: string;
  providerOrderId: string | null;
  client: Record<string, string>;
}

export interface PosPayment {
  paymentId: string;
  status: string;
  amountMinor: number;
  refundedMinor: number;
  methodSummary: string | null;
}

export function posCheckout(accessToken: string, jobId: string, amountCents: number) {
  return call<PosCheckout>(`/api/catering/jobs/${jobId}/pos/checkout`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountCents }),
  });
}

export function posCapture(accessToken: string, jobId: string, sessionId: string) {
  return call<PosPayment>(`/api/catering/jobs/${jobId}/pos/sessions/${sessionId}/capture`, accessToken, { method: "POST" });
}

export function refundPosPayment(accessToken: string, jobId: string, paymentId: string, amountCents: number | null, reason: string) {
  return call<PosPayment>(`/api/catering/jobs/${jobId}/payments/${paymentId}/refund`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountCents, reason }),
  });
}

export interface CateringJobMoney {
  subtotalCents: number;
  appliedCents: number;
  balanceDueCents: number;
  taxExemptApplies: boolean;
  taxNote: string | null;
  payments: CateringPayment[];
  taxCents: number;
  deliveryFeeCents: number;
  /** Sprint 4.1: every line and charge as the invoice carries it, and the totals. */
  breakdown?: MoneyBreakdown | null;
  /** Sprint 4.5: staff-only. */
  margin?: { costCents: number; revenueCents: number; marginCents: number; marginPercent: number | null; linesWithoutCost: number } | null;
}

/** One line as the invoice carries it (Sprint 4.1), with the tax it was saved with (4.2). */
export interface MoneyLine {
  kind: "food" | "service_charge" | "gratuity" | "fee" | "delivery";
  description: string;
  quantity: number;
  unitPriceCents: number;
  discountPercent: number;
  subtotalCents: number;
  taxed: boolean;
  taxCents: number;
  isGratuity: boolean;
  cateringItemId: string | null;
  taxId: string | null;
}

export interface MoneyBreakdown {
  lines: MoneyLine[];
  foodGrossCents: number;
  discountCents: number;
  foodCents: number;
  serviceChargeCents: number;
  gratuityCents: number;
  feesCents: number;
  deliveryCents: number;
  taxCents: number;
  totalCents: number;
}

/** An installment of the booking's schedule (Sprint 4.3). */
export interface Installment {
  id: string;
  number: number;
  kind: "deposit" | "balance" | "additional";
  label: string;
  amountCents: number;
  dueAt: string;
  paidCents: number;
  state: "scheduled" | "due" | "past_due" | "paid" | "paid_settling" | "settled";
}

export interface PaymentSchedule {
  bookingId: string;
  totalCents: number;
  paidCents: number;
  balanceCents: number;
  installments: Installment[];
  rule: { channel: string | null; serviceStyle: string | null; depositPpm: number; balanceDaysBefore: number } | null;
}

export interface CateringDocumentInfo {
  id: string;
  revision: number;
  kind: string;
  voidedAt: string | null;
}

async function call<T>(path: string, accessToken: string, init?: RequestInit): Promise<CateringResult<T>> {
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
  const text = (await response.text()).trim();
  if (!response.ok) return { ok: false, status: response.status, detail: (text || `GeekAPI answered ${response.status}.`).slice(0, 300) };
  return { ok: true, value: JSON.parse(text) as T };
}

export async function listCustomers(accessToken: string, search?: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleCustomers(search) };
  const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return call<CateringCustomer[]>(`/api/catering/customers${query}`, accessToken);
}

/** Whether this business can create customers and take orders yet: it has connected Geek-Accounting (P2.3). The demo always can. */
export async function customersConnected(accessToken: string): Promise<CateringResult<boolean>> {
  if (await sampleOn()) return { ok: true, value: true };
  const answer = await call<{ connected: boolean }>("/api/catering/customers-connection", accessToken);
  return answer.ok ? { ok: true, value: answer.value.connected } : answer;
}

export async function getCustomer(accessToken: string, id: string) {
  if (await sampleOn()) return sampleCustomer(id);
  return call<CateringCustomer>(`/api/catering/customers/${encodeURIComponent(id)}`, accessToken);
}

/** Creates (no id) or changes a customer in Geek-Accounting. */
export function saveCustomer(accessToken: string, id: string | null, body: { name: string; email: string | null; phone: string | null }) {
  return call<CateringCustomer>(id ? `/api/catering/customers/${encodeURIComponent(id)}` : "/api/catering/customers", accessToken, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function saveCustomerSettings(accessToken: string, id: string, settings: CateringCustomerSettings) {
  return call<CateringCustomer>(`/api/catering/customers/${encodeURIComponent(id)}/settings`, accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
}

/** Adds (no id) or changes one of the customer's contacts in Geek-Accounting. */
export function saveCustomerContact(accessToken: string, customerId: string, contact: {
  id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  isPrimary: boolean;
  isBillTo: boolean;
  role: string | null;
}) {
  return call<CateringCustomer>(`/api/catering/customers/${encodeURIComponent(customerId)}/contacts`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(contact),
  });
}

/** Adds a contact another customer already has to this customer, with its role here (Sprint 2.2). */
export function linkCustomerContact(accessToken: string, customerId: string, contactId: string, role: string | null) {
  return call<CateringCustomer>(`/api/catering/customers/${encodeURIComponent(customerId)}/contacts/link`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contactId, role }),
  });
}

/** Removes the contact from this customer only; it stays on any other customer. */
export function removeCustomerContact(accessToken: string, customerId: string, contactId: string) {
  return call<CateringCustomer>(`/api/catering/customers/${encodeURIComponent(customerId)}/contacts/${encodeURIComponent(contactId)}`, accessToken, {
    method: "DELETE",
  });
}

export async function jobMoney(accessToken: string, id: string) {
  if (await sampleOn()) return sampleMoney(id);
  return call<CateringJobMoney>(`/api/catering/jobs/${id}/money`, accessToken);
}

/** The booking's payment schedule (Sprint 4.3). */
export async function getSchedule(accessToken: string, bookingId: string) {
  if (await sampleOn()) return { ok: false as const, status: 404, detail: "The demo book has no schedule." };
  return call<PaymentSchedule>(`/api/catering/bookings/${bookingId}/schedule`, accessToken);
}

export function recordPayment(accessToken: string, id: string, amountCents: number, purpose: "deposit" | "balance") {
  return call<CateringPayment>(`/api/catering/jobs/${id}/payments`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountCents, purpose }),
  });
}

/** Sends a payment that has not reached Geek-Accounting again, and applies it if the job's invoice is issued (P2.4). */
export function sendPaymentToBooks(accessToken: string, jobId: string, paymentId: string) {
  return call<CateringPayment>(`/api/catering/jobs/${jobId}/payments/${paymentId}/books`, accessToken, { method: "POST" });
}

export function voidPayment(accessToken: string, id: string, reason: string) {
  return call<CateringPayment>(`/api/catering/payments/${id}/void`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
}

export async function jobDocuments(accessToken: string, id: string) {
  if (await sampleOn()) {
    const money = sampleMoney(id);
    if (!money.ok) return { ok: false as const, status: money.status, detail: money.detail };
    return { ok: true as const, value: sampleJobDocuments(id) };
  }
  return call<CateringDocumentInfo[]>(`/api/catering/jobs/${id}/documents`, accessToken);
}

export async function jobBooks(accessToken: string, id: string) {
  if (await sampleOn()) return { ok: true as const, value: { connected: false, accountGoCustomerId: null, documents: [] } satisfies CateringJobBooks };
  return call<CateringJobBooks>(`/api/catering/jobs/${id}/books`, accessToken);
}

/** Creates a draft invoice in Geek-Accounting for the job's current revision. A revision is sent once. */
/** A Geek-Accounting document of a booking (Sprint 4.7). A credit note's coveredCents is negative. */
export interface BookingInvoice {
  id: string;
  bookingId: string;
  accountGoId: string;
  number: string | null;
  kind: "invoice" | "delta" | "credit";
  coveredCents: number;
  revisions: string;
  createdAt: string;
  voidedAt: string | null;
}

export interface InvoiceOutcome {
  message: string;
  documents: BookingInvoice[];
}

export interface BookingBooks {
  documents: BookingInvoice[];
  grant: { consentVersion: number; currentConsentVersion: number; canRunInvoiceLifecycle: boolean } | null;
}

/** Sends the booking's invoice through its lifecycle (Sprint 4.7): a draft, its lines replaced, a void and reissue, or a delta or credit. */
export function sendJobInvoiceToBooks(accessToken: string, id: string) {
  return call<InvoiceOutcome>(`/api/catering/jobs/${id}/books/invoice`, accessToken, { method: "POST" });
}

/** Issues the booking's draft invoice in Geek-Accounting (Sprint 4.7). */
export function issueJobInvoice(accessToken: string, id: string) {
  return call<InvoiceOutcome>(`/api/catering/jobs/${id}/books/invoice/issue`, accessToken, { method: "POST" });
}

export async function getBookingBooks(accessToken: string, id: string) {
  if (await sampleOn()) return { ok: true as const, value: { documents: [], grant: null } satisfies BookingBooks };
  return call<BookingBooks>(`/api/catering/jobs/${id}/books/booking`, accessToken);
}

export async function proposalDocuments(accessToken: string, proposalVersionId: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleProposalDocuments(proposalVersionId) };
  return call<CateringDocumentInfo[]>(`/api/catering/proposals/${proposalVersionId}/documents`, accessToken);
}
