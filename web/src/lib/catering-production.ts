import "server-only";
import type { DietaryNeed } from "@/lib/catering-jobs";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import type { CateringResult } from "@/lib/catering-api";
import type { CateringDocumentInfo } from "@/lib/catering-ledger";
import type { CateringLine } from "@/lib/catering-jobs";
import { sampleDrive, sampleKitchen, sampleLocations, sampleRecipes, sampleStations } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";

export interface CateringStation {
  id: string;
  locationId: string;
  name: string;
  sortOrder: number;
}

export interface CateringPrepItem {
  id: string;
  stationId: string;
  stationName: string;
  stationSort: number;
  name: string;
  quantityPerUnit: number;
  unit: string;
  sortOrder: number;
}

export interface CateringRecipe {
  id: string;
  locationId: string;
  cateringItemId: string;
  name: string;
  prepItems: CateringPrepItem[];
}

export interface CateringKitchenTask {
  stationName: string;
  stationSort: number;
  name: string;
  quantity: number;
  unit: string;
  hasRecipe: boolean;
}

export interface CateringKitchenStop {
  id: string;
  venue: string;
  serviceStyle: string;
  guestCount: number;
  status: string;
  revision: number;
  version: number;
  kitchenReadyAt: string;
  deliverByAt: string;
  dietaryNotes: string | null;
  tasks: CateringKitchenTask[];
  locationId: string;
  dietaryNeeds?: DietaryNeed[] | null;
}

export interface CateringDeliveryProof {
  id: string;
  fulfillmentId: string;
  receivedBy: string;
  note: string | null;
  deliveredAt: string;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface CateringDriverStop {
  id: string;
  venue: string;
  serviceStyle: string;
  guestCount: number;
  status: string;
  revision: number;
  version: number;
  driverPickupAt: string;
  deliverByAt: string;
  dietaryNotes: string | null;
  lines: CateringLine[];
  proof: CateringDeliveryProof | null;
  locationId: string;
  /** The driver and setup note (Sprint 2.5). */
  driverNote?: string | null;
}

async function call<T>(path: string, accessToken: string, init?: RequestInit): Promise<CateringResult<T>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "The demo book is not saved." };
  const response = await fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(await businessHeader(accessToken)),
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const text = (await response.text()).trim();
    return { ok: false, status: response.status, detail: (text || `GeekAPI answered ${response.status}.`).slice(0, 300) };
  }
  return { ok: true, value: (await response.json()) as T };
}

export async function listStations(accessToken: string, locationId: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleStations(locationId) };
  return call<CateringStation[]>(`/api/catering/stations?locationId=${encodeURIComponent(locationId)}`, accessToken);
}

export function saveStation(accessToken: string, body: { id?: string; locationId: string; name: string; sortOrder: number }) {
  return call<CateringStation>("/api/catering/stations", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function listRecipes(accessToken: string, locationId: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleRecipes(locationId) };
  return call<CateringRecipe[]>(`/api/catering/recipes?locationId=${encodeURIComponent(locationId)}`, accessToken);
}

export function saveRecipe(
  accessToken: string,
  body: {
    locationId: string;
    cateringItemId: string;
    name: string;
    prepItems: { stationId: string; name: string; quantityPerUnit: number; unit: string; sortOrder: number }[];
  },
) {
  return call<CateringRecipe>("/api/catering/recipes", accessToken, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Each location's name and time zone (1.1), which Kitchen and Drive need and a driver may not read from Settings. */
export async function productionLocations(accessToken: string) {
  if (await sampleOn()) {
    return { ok: true as const, value: sampleLocations().map(({ id, name, timeZone }) => ({ id, name, timeZone })) };
  }
  return call<{ id: string; name: string; timeZone: string | null }[]>("/api/catering/production/locations", accessToken);
}

export async function kitchenDay(accessToken: string, date: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleKitchen(date) };
  return call<CateringKitchenStop[]>(`/api/catering/kitchen?date=${encodeURIComponent(date)}`, accessToken);
}

export async function driverDay(accessToken: string, date: string) {
  if (await sampleOn()) return { ok: true as const, value: sampleDrive(date) };
  return call<CateringDriverStop[]>(`/api/catering/drive?date=${encodeURIComponent(date)}`, accessToken);
}

export function moveJob(accessToken: string, id: string, version: number, status: "in_production" | "out_for_delivery") {
  return call<unknown>(`/api/catering/jobs/${id}/production`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json", "If-Match": `"${version}"` },
    body: JSON.stringify({ status }),
  });
}

export function issueLabels(accessToken: string, id: string) {
  return call<CateringDocumentInfo>(`/api/catering/jobs/${id}/labels`, accessToken, { method: "POST" });
}

export function recordProof(accessToken: string, id: string, receivedBy: string, note: string | null) {
  return call<CateringDeliveryProof>(`/api/catering/jobs/${id}/proof`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ receivedBy, note }),
  });
}

export function voidProof(accessToken: string, id: string, reason: string) {
  return call<CateringDeliveryProof>(`/api/catering/proofs/${id}/void`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
}
