import "server-only";
import { businessHeader } from "@/lib/active-business";
import type { CateringResult } from "@/lib/catering-api";
import { oauthConfig } from "@/lib/env";
import { sampleCustomers, sampleJobList } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";

/** One search result and the second line under it (Sprint 2.1). When is a job's deliver-by or a quote's event time. */
export interface SearchHit {
  id: string;
  title: string;
  detail: string | null;
  when?: string | null;
}

export interface SearchResults {
  accounts: SearchHit[];
  contacts: SearchHit[];
  jobs: SearchHit[];
  quotes: SearchHit[];
}

export interface StaffNotification {
  id: string;
  type: string;
  title: string;
  detail: string | null;
  jobId: string | null;
  /** Sprint 6: the quote a proposal notification is about. */
  quoteId?: string | null;
  createdAt: string;
  read: boolean;
}

export interface NotificationFeed {
  unread: number;
  items: StaffNotification[];
}

const EMPTY: SearchResults = { accounts: [], contacts: [], jobs: [], quotes: [] };

async function call<T>(path: string, accessToken: string, init?: RequestInit): Promise<CateringResult<T>> {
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

/** Customers, contacts, jobs and quotes matching from two characters: name, email, phone (any format) or a job number. */
export async function searchCatering(accessToken: string, query: string): Promise<CateringResult<SearchResults>> {
  const q = query.trim();
  if (q.length < 2) return { ok: true, value: EMPTY };
  if (await sampleOn()) return { ok: true, value: sampleSearch(q) };
  return call<SearchResults>(`/api/catering/search?q=${encodeURIComponent(q)}`, accessToken);
}

export async function getNotifications(accessToken: string): Promise<CateringResult<NotificationFeed>> {
  if (await sampleOn()) return { ok: true, value: { unread: 0, items: [] } };
  return call<NotificationFeed>("/api/catering/notifications?limit=20", accessToken);
}

/** Marks one notification read for the signed-in person, or all of them. */
export function markNotificationsRead(accessToken: string, id: string | null) {
  return call<NotificationFeed>(id ? `/api/catering/notifications/${id}/read` : "/api/catering/notifications/read", accessToken, { method: "POST" });
}

/** The demo's search: its made-up customers and their contacts and jobs. */
function sampleSearch(q: string): SearchResults {
  const term = q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  const hit = (value: string | null | undefined) =>
    !!value && (value.toLowerCase().includes(term) || (digits.length >= 4 && value.replace(/\D/g, "").includes(digits)));
  const customers = sampleCustomers().filter((c) => hit(c.name) || hit(c.email) || hit(c.phone) || c.contacts.some((k) => hit(k.name) || hit(k.email) || hit(k.phone)));
  const ids = new Set(customers.map((c) => c.id));
  return {
    accounts: customers.slice(0, 5).map((c) => {
      const primary = c.contacts.find((k) => k.isPrimary) ?? c.contacts[0];
      return { id: c.id, title: c.name, detail: primary ? [primary.name, primary.phone].filter(Boolean).join(" · ") : null };
    }),
    contacts: sampleCustomers()
      .flatMap((c) => c.contacts.filter((k) => hit(k.name) || hit(k.email) || hit(k.phone)).map((k) => ({ id: c.id, title: k.name, detail: [c.name, k.phone].filter(Boolean).join(" · ") })))
      .slice(0, 5),
    jobs: sampleJobList()
      .filter((j) => (j.customerId && ids.has(j.customerId)) || j.id.startsWith(term))
      .slice(0, 5)
      .map((j) => ({ id: j.id, title: j.accountName ?? j.contactName ?? "Job", detail: `Job ${j.id.slice(0, 8)} · ${j.guestCount} guests · ${j.status.replace(/_/g, " ")}`, when: j.deliverByAt })),
    quotes: [],
  };
}
