"use server";

import {
  capturePayment,
  checkout,
  publicSlots,
  requestHouseCode,
  verifyHouseCode,
  type CheckoutAnswer,
  type CheckoutWrite,
  type GuestSlotDay,
} from "@/lib/catering-public";

const ID = /^[0-9a-f-]{36}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TRY_AGAIN = "We couldn't reach the kitchen just now. Your cart is saved; try again in a moment, or call us.";
const NOT_OPEN = "Online ordering isn't open yet. Call us or request a quote.";

export type SlotsResult = { ok: true; day: GuestSlotDay } | { ok: false; message: string };

/** The day's slots (Sprint 5.2), asked once each time the guest changes the date, the service, or the cart's size. */
export async function loadSlots(locationId: string, date: string, delivery: boolean, orderCents: number, menu: string | null = null): Promise<SlotsResult> {
  if (!ID.test(locationId) || !DATE.test(date)) return { ok: false, message: "Pick a date." };
  const slug = menu && /^[a-z0-9-]{2,42}$/.test(menu) ? menu : null;
  const day = await publicSlots(locationId, date, delivery, Number.isFinite(orderCents) ? orderCents : 0, slug);
  if (day.ok) return { ok: true, day: day.value };
  return { ok: false, message: day.status === 412 ? NOT_OPEN : day.status === 400 ? day.detail : TRY_AGAIN };
}

/** What the guest's step 3 hears back: placed (with a payment to finish, or done), full with the next time, or a sentence to fix. */
export type CheckoutResult =
  | { kind: "placed"; answer: CheckoutAnswer }
  | { kind: "full"; answer: CheckoutAnswer }
  | { kind: "refused"; message: string; quoteLink?: boolean };

function refused(status: number, detail: string): CheckoutResult {
  if (status === 412) return { kind: "refused", message: detail || NOT_OPEN, quoteLink: true };
  if (status === 400 || status === 402) return { kind: "refused", message: detail, quoteLink: /quote/i.test(detail) };
  return { kind: "refused", message: TRY_AGAIN };
}

/** Checkout (Sprint 5.6). Every refusal is a sentence; the page keeps the cart and the fields. */
export async function placeCheckout(body: CheckoutWrite): Promise<CheckoutResult> {
  if (!ID.test(body.order.locationId)) return { kind: "refused", message: "Choose a location." };
  if (body.payment !== "card" && body.payment !== "invoice") return { kind: "refused", message: "Choose how to pay." };
  const placed = await checkout(body);
  if (placed.ok) return { kind: "placed", answer: placed.value };
  if ("answer" in placed) return { kind: "full", answer: placed.answer };
  return refused(placed.status, placed.detail);
}

/** The card was approved in the provider's fields: capture it and settle the order. */
export async function finishPayment(orderId: string, sessionId: string, token: string): Promise<CheckoutResult> {
  if (!ID.test(orderId) || !ID.test(sessionId) || !token) return { kind: "refused", message: "That payment is not valid. Start checkout again." };
  const captured = await capturePayment(orderId, sessionId, token);
  if (captured.ok) return { kind: "placed", answer: captured.value };
  if ("answer" in captured) return { kind: "full", answer: captured.answer };
  return refused(captured.status, captured.detail);
}

/** A house account asks for its code; the answer is the same whether or not the email is on one. */
export async function sendHouseCode(email: string): Promise<{ ok: boolean; message: string }> {
  const sent = await requestHouseCode(email.trim());
  if (sent.ok) return { ok: true, message: sent.value.message };
  return { ok: false, message: sent.status === 400 ? sent.detail : TRY_AGAIN };
}

export async function checkHouseCode(email: string, code: string): Promise<{ ok: true; token: string; name: string } | { ok: false; message: string }> {
  const checked = await verifyHouseCode(email.trim(), code.trim());
  if (checked.ok) return { ok: true, token: checked.value.token, name: checked.value.name };
  return { ok: false, message: checked.status === 400 ? checked.detail : TRY_AGAIN };
}
