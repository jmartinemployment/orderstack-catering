"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { importSupplierCsv, savePortalSupplier } from "@/lib/catering-suppliers";
import type { SupplierOrderingMode } from "@/lib/supplier-types";
import { readSession } from "@/lib/session";

function back(message: string): never {
  redirect(`/suppliers?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function requireToken(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) back("Sign in again to manage food suppliers.");
  return session.accessToken;
}

export async function saveSupplierAction(form: FormData) {
  const token = await requireToken();
  const id = String(form.get("id") ?? "").trim() || null;
  const minDollars = Number(form.get("minimumOrderDollars") ?? 0);
  const res = await savePortalSupplier(token, id, {
    templateSlug: String(form.get("templateSlug") ?? "").trim() || null,
    displayName: String(form.get("displayName") ?? "").trim(),
    orderingMode: (String(form.get("orderingMode") ?? "email_po") as SupplierOrderingMode),
    accountNumber: String(form.get("accountNumber") ?? "").trim() || null,
    orderEndpointUrl: String(form.get("orderEndpointUrl") ?? "").trim() || null,
    orderEmail: String(form.get("orderEmail") ?? "").trim() || null,
    shipToAddress: String(form.get("shipToAddress") ?? "").trim() || null,
    deliveryDays: String(form.get("deliveryDays") ?? "")
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean),
    cutoffTime: String(form.get("cutoffTime") ?? "").trim() || null,
    minimumOrderCents: Number.isNaN(minDollars) ? 0 : Math.max(0, Math.round(minDollars * 100)),
    apiCredentialsPlain: String(form.get("apiCredentials") ?? "").trim() || null,
    onlineOrderingEnabled: form.get("onlineOrderingEnabled") === "on",
  });
  if (!res.ok) back(res.detail);
  back(`Saved supplier "${res.value.displayName}".`);
}

export async function importCsvAction(form: FormData) {
  const token = await requireToken();
  const supplierId = String(form.get("supplierId") ?? "").trim();
  const csv = String(form.get("csv") ?? "").trim();
  if (!supplierId || !csv) back("Paste order-guide CSV rows before importing.");
  const res = await importSupplierCsv(token, supplierId, csv);
  if (!res.ok) back(res.detail);
  back(`Imported ${res.value.imported} catalog items from the order guide.`);
}
