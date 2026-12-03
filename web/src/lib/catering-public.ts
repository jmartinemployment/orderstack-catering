import "server-only";
import { oauthConfig } from "@/lib/env";
import type { CateringDeliveryZone, CateringItem, CateringResult } from "@/lib/catering-api";
import type { CateringEventWrite, CateringLine } from "@/lib/catering-jobs";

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
}

async function call<T>(path: string, init?: RequestInit): Promise<CateringResult<T>> {
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const text = (await response.text()).trim();
  if (!response.ok) return { ok: false, status: response.status, detail: text.slice(0, 300) || `GeekAPI answered ${response.status}.` };
  return { ok: true, value: JSON.parse(text) as T };
}

export function publicMenu() {
  return call<CateringItem[]>("/api/catering/public/menu");
}

export function publicZones() {
  return call<CateringDeliveryZone[]>("/api/catering/public/zones");
}

export function placeOrder(body: CateringEventWrite) {
  return call<{ id: string }>("/api/catering/public/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function requestQuote(body: CateringEventWrite) {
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
