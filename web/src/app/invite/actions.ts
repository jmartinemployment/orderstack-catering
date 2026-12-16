"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { acceptClientInvite } from "@/lib/catering-clients";
import { BUSINESS_COOKIE, businessCookieOptions } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import { readSession, writeSession } from "@/lib/session";
import { renewSession } from "@/lib/session-renewal";

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function acceptInviteAction(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  if (!code || code.length > 200) redirect("/");
  const jar = await cookies();
  const session = await readSession(jar);
  if (!session) redirect(`/api/auth/login?returnTo=${encodeURIComponent(`/invite?code=${code}`)}`);

  const name = String(formData.get("name") ?? "").trim();
  const company = String(formData.get("company") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  if (!name) redirect(`/invite?code=${encodeURIComponent(code)}&notice=${encodeURIComponent("Enter your name.")}`);

  const joined = await acceptClientInvite(session.accessToken, code, { name, company, phone });
  if (!joined.ok) {
    redirect(`/invite?code=${encodeURIComponent(code)}&notice=${encodeURIComponent("This invitation could not be accepted. Ask your caterer for a fresh link.")}`);
  }
  jar.set(BUSINESS_COOKIE, joined.value.businessId.toLowerCase(), businessCookieOptions(oauthConfig.cookieSecure));
  try {
    const renewed = await renewSession(session, Number.MAX_SAFE_INTEGER);
    if (renewed.kind === "renewed") await writeSession(jar, jar, renewed.session);
  } catch {
    // Next request renews automatically.
  }
  redirect("/portal");
}

export async function continueAsClientAction(formData: FormData) {
  const businessId = String(formData.get("businessId") ?? "").trim().toLowerCase();
  if (!GUID.test(businessId)) redirect("/portal");
  const jar = await cookies();
  jar.set(BUSINESS_COOKIE, businessId, businessCookieOptions(oauthConfig.cookieSecure));
  redirect("/portal");
}
