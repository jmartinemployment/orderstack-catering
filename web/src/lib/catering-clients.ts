import "server-only";
import { businessHeader } from "@/lib/active-business";
import type { CateringResult } from "@/lib/catering-api";
import { oauthConfig } from "@/lib/env";
import type { TenantBrand } from "@/lib/catering-public";

/**
 * Clients (the portal): a person who orders from a caterer signs in to this same site and sees the caterer's brand and only their own
 * account. GeekOAuth holds the catering.client role; GeekAPI holds who they are and the account staff linked them to.
 */
export type ClientStatus = "pending" | "active" | "declined" | "removed";

export interface ClientLogin {
  userId: string;
  email: string;
  name: string;
  company: string | null;
  phone: string | null;
  status: ClientStatus;
  customerId: string | null;
  contactId: string | null;
  customerName: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  /** The account is a house account: the client may pay on invoice. */
  payLater: boolean;
}

export interface ClientInvite {
  id: string;
  email: string;
  name: string;
  customerId: string;
  contactId: string | null;
  customerName: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface ClientRoster {
  logins: ClientLogin[];
  invites: ClientInvite[];
}

/** The person's standing at a caterer, from its join link: login null means they have not asked yet. */
export interface JoinStatus {
  businessId: string;
  brand: TenantBrand;
  login: ClientLogin | null;
}

async function call<T>(accessToken: string, path: string, init?: RequestInit, withBusiness = true): Promise<CateringResult<T>> {
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(withBusiness ? await businessHeader(accessToken) : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = (await response.text()).trim();
  if (!response.ok) return { ok: false, status: response.status, detail: text.slice(0, 300) || `GeekAPI answered ${response.status}.` };
  return { ok: true, value: (text ? JSON.parse(text) : null) as T };
}

const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// ---- the client's side: joining a caterer by its link, and their own sign-in -----------------------------------------------------------

/** The join page names its caterer by slug, so no business header is sent: the person may belong to none yet. */
export function joinStatus(accessToken: string, slug: string) {
  return call<JoinStatus>(accessToken, `/api/catering/client/join/${encodeURIComponent(slug)}`, undefined, false);
}

export function joinCaterer(accessToken: string, slug: string, body: { name: string; company: string | null; phone: string | null; invite: string | null }) {
  return call<JoinStatus>(accessToken, `/api/catering/client/join/${encodeURIComponent(slug)}`, json(body), false);
}

/** The signed-in client's own sign-in at their caterer; 404 when they are not an active client there. */
export function myClientLogin(accessToken: string) {
  return call<ClientLogin>(accessToken, "/api/catering/client/me");
}

// ---- the staff side: Client sign-ins -----------------------------------------------------------------------------------------------

export function clientRoster(accessToken: string) {
  return call<ClientRoster>(accessToken, "/api/catering/clients");
}

/** Approve as an existing account (and contact), or with no account as a new one made from what the person entered. */
export function approveClient(accessToken: string, userId: string, customerId: string | null, contactId: string | null) {
  return call<ClientLogin>(accessToken, `/api/catering/clients/${encodeURIComponent(userId)}/approve`, json({ customerId, contactId }));
}

export function declineClient(accessToken: string, userId: string) {
  return call<ClientLogin>(accessToken, `/api/catering/clients/${encodeURIComponent(userId)}/decline`, { method: "POST" });
}

export function removeClient(accessToken: string, userId: string) {
  return call<ClientLogin>(accessToken, `/api/catering/clients/${encodeURIComponent(userId)}/remove`, { method: "POST" });
}

export function inviteClient(accessToken: string, body: { email: string; name: string; customerId: string; contactId: string | null }) {
  return call<ClientInvite>(accessToken, "/api/catering/clients/invites", json(body));
}

export function withdrawInvite(accessToken: string, id: string) {
  return call<null>(accessToken, `/api/catering/clients/invites/${encodeURIComponent(id)}`, { method: "DELETE" });
}
