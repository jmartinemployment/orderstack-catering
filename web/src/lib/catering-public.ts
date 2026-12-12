import "server-only";
import { headers } from "next/headers";
import { GUEST_HOST_HEADER } from "@/lib/guest-host";
import { oauthConfig } from "@/lib/env";
import type { CateringDeliveryZone, CateringItem, CateringResult } from "@/lib/catering-api";
import type { CateringLine, DietaryNeed } from "@/lib/catering-jobs";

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
  locations: { id: string; name: string; timeZone: string | null; quoteReplyTime?: string | null }[];
  /** False while the business cannot take online orders yet (P2.3); /quote is always open. Absent means open. */
  orderingOpen?: boolean;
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

export function publicMenu(locationId?: string | null) {
  return call<CateringItem[]>(at("/api/catering/public/menu", locationId));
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
  lines: { cateringItemId: string; quantity: number | null }[];
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  dietaryNotes: string | null;
}

export function placeOrder(body: GuestOrderWrite) {
  return call<{ id: string }>("/api/catering/public/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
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
