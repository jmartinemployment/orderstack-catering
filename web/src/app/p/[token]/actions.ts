"use server";

import { headers } from "next/headers";
import {
  acceptProposal,
  captureDeposit,
  priceProposal,
  requestChange,
  startDeposit,
  type AcceptWrite,
  type DepositStart,
  type ProposalPage,
  type ProposalPrice,
} from "@/lib/catering-public";

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const ID = /^[0-9a-f-]{36}$/i;
const TRY_AGAIN = "We couldn't reach the kitchen just now. Try again in a moment, or reply to the email you received.";

export type AcceptResult =
  | { kind: "accepted"; page: ProposalPage }
  | { kind: "changed" }
  | { kind: "refused"; message: string };

/**
 * Accept (Sprint 6.3): the typed name and the tick for this version, the client's picks and gratuity, and where it came from (the
 * address the request reached this site from, which GeekAPI records with the acceptance).
 */
export async function acceptAction(token: string, bookingVersion: number, body: Omit<AcceptWrite, "ipAddress" | "userAgent">): Promise<AcceptResult> {
  if (!TOKEN.test(token) || !ID.test(body.versionId) || !Number.isInteger(bookingVersion)) return { kind: "refused", message: "That link is not valid." };
  const incoming = await headers();
  const ip = (incoming.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || incoming.get("x-real-ip") || null;
  const accepted = await acceptProposal(token, bookingVersion, {
    ...body,
    name: body.name.trim().slice(0, 120),
    ipAddress: ip,
    userAgent: incoming.get("user-agent")?.slice(0, 400) ?? null,
  });
  if (accepted.ok) return { kind: "accepted", page: accepted.value };
  if (accepted.status === 409) return { kind: "changed" };
  return { kind: "refused", message: accepted.status === 400 && "detail" in accepted ? accepted.detail : TRY_AGAIN };
}

/** The total for the picks so far (6.2). */
export async function priceAction(token: string, body: { versionId: string; picks: AcceptWrite["picks"]; gratuityPpm: number | null }):
  Promise<ProposalPrice | null> {
  if (!TOKEN.test(token) || !ID.test(body.versionId)) return null;
  const priced = await priceProposal(token, body);
  return priced.ok ? priced.value : null;
}

/** Ask for a change (6.4). */
export async function changeAction(token: string, body: { versionId: string | null; name: string; email: string; message: string }):
  Promise<{ ok: boolean; message: string }> {
  if (!TOKEN.test(token)) return { ok: false, message: "That link is not valid." };
  const sent = await requestChange(token, {
    versionId: body.versionId && ID.test(body.versionId) ? body.versionId : null,
    name: body.name.trim(),
    email: body.email.trim(),
    message: body.message.trim(),
  });
  if (sent.ok) return { ok: true, message: sent.value.message };
  return { ok: false, message: sent.status === 400 ? sent.detail : TRY_AGAIN };
}

/** The deposit due on acceptance (6.9): starts the payment in the provider's hosted fields. */
export async function depositStartAction(token: string): Promise<{ ok: true; deposit: DepositStart } | { ok: false; message: string }> {
  if (!TOKEN.test(token)) return { ok: false, message: "That link is not valid." };
  const started = await startDeposit(token);
  if (started.ok) return { ok: true, deposit: started.value };
  return { ok: false, message: started.status === 400 || started.status === 412 ? started.detail : TRY_AGAIN };
}

/** The card was approved in the provider's fields: capture it. Paid confirms the booking. */
export async function depositCaptureAction(token: string, sessionId: string): Promise<{ ok: boolean; message: string }> {
  if (!TOKEN.test(token) || !ID.test(sessionId)) return { ok: false, message: "That payment is not valid. Reload the page." };
  const captured = await captureDeposit(token, sessionId);
  if (captured.ok) {
    return "message" in captured.value
      ? { ok: true, message: captured.value.message }
      : { ok: true, message: "Thank you. Your deposit is paid and your booking is confirmed." };
  }
  return { ok: false, message: captured.status === 402 || captured.status === 400 || captured.status === 412 ? captured.detail : TRY_AGAIN };
}
