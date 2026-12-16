"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createPurchaseOrder,
  receivePurchaseOrder,
  saveIngredient,
  submitPurchaseOrder,
} from "@/lib/catering-suppliers";
import { readSession } from "@/lib/session";

function back(tab: string, message: string): never {
  redirect(`/purchasing?tab=${encodeURIComponent(tab)}&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function requireToken(tab: string): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) back(tab, "Sign in again to manage purchasing.");
  return session.accessToken;
}

export async function createPoAction(form: FormData) {
  const token = await requireToken("orders");
  const portalSupplierId = String(form.get("portalSupplierId") ?? "").trim();
  const requestedDeliveryDate = String(form.get("requestedDeliveryDate") ?? "").trim();
  const sku = String(form.get("sku") ?? "").trim() || "ITEM";
  const description = String(form.get("description") ?? "").trim();
  const qty = Number(form.get("quantityOrdered") ?? 0);
  const priceDollars = Number(form.get("unitPriceDollars") ?? 0);
  const notes = String(form.get("notes") ?? "").trim() || null;

  if (!portalSupplierId || !requestedDeliveryDate || !description || !(qty > 0)) {
    back("orders", "Select a supplier, delivery date, description, and positive quantity.");
  }

  const res = await createPurchaseOrder(token, {
    portalSupplierId,
    requestedDeliveryDate,
    notes,
    lines: [{ sku, description, quantityOrdered: qty, unitPriceCents: Math.max(0, Math.round(priceDollars * 100)) }],
  });
  if (!res.ok) back("orders", res.detail);
  back("orders", `Created draft purchase order ${res.value.poNumber}.`);
}

export async function submitPoAction(form: FormData) {
  const token = await requireToken("orders");
  const id = String(form.get("id") ?? "").trim();
  if (!id) back("orders", "Purchase order ID is missing.");
  const res = await submitPurchaseOrder(token, id);
  if (!res.ok) back("orders", res.detail);
  back("orders", `Submitted ${res.value.order.poNumber} online.`);
}

export async function receivePoAction(form: FormData) {
  const token = await requireToken("orders");
  const id = String(form.get("id") ?? "").trim();
  const invoiceNumber = String(form.get("invoiceNumber") ?? "").trim() || null;
  const invoiceDollars = Number(form.get("invoiceTotalDollars") ?? 0);
  const notes = String(form.get("notes") ?? "").trim() || null;
  const res = await receivePurchaseOrder(token, id, {
    invoiceNumber,
    invoiceTotalCents: Math.max(0, Math.round(invoiceDollars * 100)),
    notes,
    lines: [],
  });
  if (!res.ok) back("orders", res.detail);
  back("orders", `Marked ${res.value.poNumber} received and logged 3-way invoice match.`);
}

export async function saveIngredientAction(form: FormData) {
  const token = await requireToken("ingredients");
  const name = String(form.get("name") ?? "").trim();
  const defaultUnit = String(form.get("defaultUnit") ?? "lb").trim();
  const yieldPercent = Number(form.get("yieldPercent") ?? 100);
  const parLevel = Number(form.get("parLevel") ?? 0);
  const costDollars = Number(form.get("unitCostDollars") ?? 0);
  const allergens = String(form.get("allergens") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const mayContain = String(form.get("mayContainAllergens") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!name) back("ingredients", "Ingredient name is required.");
  const res = await saveIngredient(token, {
    name,
    defaultUnit,
    yieldPercent: Number.isNaN(yieldPercent) ? 100 : yieldPercent,
    parLevel: Number.isNaN(parLevel) ? 0 : parLevel,
    allergens,
    mayContainAllergens: mayContain,
    unitCostCents: Number.isNaN(costDollars) ? 0 : Math.max(0, Math.round(costDollars * 100)),
  });
  if (!res.ok) back("ingredients", res.detail);
  back("ingredients", `Saved ingredient "${res.value.name}" for live recipe costing and allergen roll-up.`);
}
