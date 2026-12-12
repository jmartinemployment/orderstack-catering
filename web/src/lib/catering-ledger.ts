import "server-only";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import type { CateringResult } from "@/lib/catering-api";
import { sampleAccount, sampleAccounts, sampleJobDocuments, sampleMoney, sampleProposalDocuments } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";

export interface CateringAccount {
  id: string;
  locationId: string;
  name: string;
  billingEmail: string | null;
  terms: string | null;
  creditLimitCents: number | null;
  taxExempt: boolean;
  taxCertificate: string | null;
  taxCertificateExpiresOn: string | null;
  /** The Geek-Accounting customer this account bills to (cus_...). Absent until it is created there. */
  accountGoCustomerId?: string | null;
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

export async function listAccounts(accessToken: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleAccounts() };
  return call<CateringAccount[]>("/api/catering/accounts", accessToken);
}

export async function getAccount(accessToken: string, id: string) {
  if (await sampleOn()) return sampleAccount(id);
  return call<CateringAccount>(`/api/catering/accounts/${id}`, accessToken);
}

export function updateAccount(accessToken: string, id: string, body: {
  terms: string | null;
  creditLimitCents: number | null;
  taxExempt: boolean;
  taxCertificate: string | null;
  taxCertificateExpiresOn: string | null;
}) {
  return call<CateringAccount>(`/api/catering/accounts/${id}`, accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function jobMoney(accessToken: string, id: string) {
  if (await sampleOn()) return sampleMoney(id);
  return call<CateringJobMoney>(`/api/catering/jobs/${id}/money`, accessToken);
}

export function recordPayment(accessToken: string, id: string, amountCents: number, purpose: "deposit" | "balance") {
  return call<CateringPayment>(`/api/catering/jobs/${id}/payments`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountCents, purpose }),
  });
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

/** Creates the account's customer in Geek-Accounting, or answers the one it already has. */
export function linkAccountToBooks(accessToken: string, id: string) {
  return call<CateringAccount>(`/api/catering/accounts/${id}/books`, accessToken, { method: "POST" });
}

export async function jobBooks(accessToken: string, id: string) {
  if (await sampleOn()) return { ok: true as const, value: { connected: false, accountGoCustomerId: null, documents: [] } satisfies CateringJobBooks };
  return call<CateringJobBooks>(`/api/catering/jobs/${id}/books`, accessToken);
}

/** Creates a draft invoice in Geek-Accounting for the job's current revision. A revision is sent once. */
export function sendJobInvoiceToBooks(accessToken: string, id: string) {
  return call<CateringBooksDocument>(`/api/catering/jobs/${id}/books/invoice`, accessToken, { method: "POST" });
}

export async function proposalDocuments(accessToken: string, proposalVersionId: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleProposalDocuments(proposalVersionId) };
  return call<CateringDocumentInfo[]>(`/api/catering/proposals/${proposalVersionId}/documents`, accessToken);
}
