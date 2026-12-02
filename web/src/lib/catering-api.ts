import "server-only";
import { oauthConfig } from "@/lib/env";

export interface CateringLocation {
  id: string;
  name: string;
}

export interface CateringItem {
  id: string;
  locationId: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  leadTimeMinutes: number;
  minQty: number | null;
  maxQty: number | null;
  unitPriceCents: number;
  version: number;
}

export type CateringResult<T> = { ok: true; value: T } | { ok: false; status: number; detail: string };

async function readDetail(response: Response): Promise<string> {
  const text = (await response.text()).trim();
  if (!text) return `GeekAPI answered ${response.status}.`;
  try {
    const body = JSON.parse(text) as { title?: string; detail?: string; error?: string };
    return body.detail || body.title || body.error || text.slice(0, 300);
  } catch {
    return text.slice(0, 300);
  }
}

async function geekApi(path: string, accessToken: string, init?: RequestInit): Promise<Response> {
  return fetch(new URL(path, `${oauthConfig.geekApiUrl}/`), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
}

export async function listLocations(accessToken: string): Promise<CateringResult<CateringLocation[]>> {
  const response = await geekApi("/api/catering/locations", accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringLocation[] };
}

export async function listItems(accessToken: string, locationId: string): Promise<CateringResult<CateringItem[]>> {
  const response = await geekApi(`/api/catering/items?locationId=${encodeURIComponent(locationId)}`, accessToken);
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringItem[] };
}

export interface MenuWrite {
  locationId: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  leadTimeMinutes: number;
  minQty: number | null;
  maxQty: number | null;
  unitPriceCents: number;
}

export function parseMenuWrite(form: FormData): { ok: true; value: MenuWrite } | { ok: false; detail: string } {
  const locationId = String(form.get("locationId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const pricingMode = String(form.get("pricingMode") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(locationId)) return { ok: false, detail: "A location is required." };
  if (!name) return { ok: false, detail: "A name is required." };
  if (pricingMode !== "per_person" && pricingMode !== "fixed") {
    return { ok: false, detail: "Pricing mode must be per person or fixed." };
  }
  const servingsRaw = String(form.get("servings") ?? "").trim();
  let servings: number | null = null;
  if (servingsRaw) {
    if (!/^\d+$/.test(servingsRaw)) return { ok: false, detail: "Servings must be a whole number." };
    servings = Number(servingsRaw);
  }
  if (pricingMode === "per_person" && (servings === null || servings < 1)) {
    return { ok: false, detail: "A per-person item requires servings of at least 1." };
  }
  if (pricingMode === "fixed" && servings !== null) {
    return { ok: false, detail: "A fixed item has no servings." };
  }
  const leadRaw = String(form.get("leadTimeMinutes") ?? "").trim();
  if (!/^\d+$/.test(leadRaw)) return { ok: false, detail: "Lead time must be zero or more minutes." };
  const price = cents(String(form.get("unitPrice") ?? ""));
  if (price === null) return { ok: false, detail: "Unit price must be a dollar amount with at most two decimal places." };
  const minQty = optionalQty(form.get("minQty"), "Minimum quantity");
  if (typeof minQty === "string") return { ok: false, detail: minQty };
  const maxQty = optionalQty(form.get("maxQty"), "Maximum quantity");
  if (typeof maxQty === "string") return { ok: false, detail: maxQty };
  if (minQty !== null && maxQty !== null && minQty > maxQty) {
    return { ok: false, detail: "Minimum quantity cannot exceed maximum quantity." };
  }
  return {
    ok: true,
    value: {
      locationId,
      name,
      pricingMode,
      servings,
      leadTimeMinutes: Number(leadRaw),
      minQty,
      maxQty,
      unitPriceCents: price,
    },
  };
}

function cents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

function optionalQty(value: FormDataEntryValue | null, label: string): number | null | string {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) return `${label} must be a whole number.`;
  return Number(raw);
}

export async function createItem(accessToken: string, write: MenuWrite): Promise<CateringResult<CateringItem>> {
  const response = await geekApi("/api/catering/items", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(write),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringItem };
}

export async function updateItem(
  accessToken: string,
  id: string,
  version: number,
  write: MenuWrite,
): Promise<CateringResult<CateringItem>> {
  const response = await geekApi(`/api/catering/items/${id}`, accessToken, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "If-Match": `"${version}"`,
    },
    body: JSON.stringify({
      name: write.name,
      pricingMode: write.pricingMode,
      servings: write.servings,
      leadTimeMinutes: write.leadTimeMinutes,
      minQty: write.minQty,
      maxQty: write.maxQty,
      unitPriceCents: write.unitPriceCents,
    }),
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await readDetail(response) };
  return { ok: true, value: (await response.json()) as CateringItem };
}

export function dollars(cents: number): string {
  return (cents / 100).toFixed(2);
}
