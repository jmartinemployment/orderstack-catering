"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BUSINESS_COOKIE, businessCookieOptions } from "@/lib/active-business";
import { joinCaterer } from "@/lib/catering-clients";
import { oauthConfig } from "@/lib/env";
import { isSlug } from "@/lib/guest-host";
import { membershipsFrom } from "@/lib/memberships";
import { readSession, writeSession } from "@/lib/session";
import { renewSession } from "@/lib/session-renewal";

const BUSINESS_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(form: FormData, name: string, max: number): string | null {
  const value = String(form.get(name) ?? "").trim();
  return value ? value.slice(0, max) : null;
}

/**
 * Opens the caterer's pages as its client: picks the business, then goes to Order. When the sign-in does not carry the client role yet
 * (it was just granted), the token is renewed now: GeekOAuth reads memberships afresh on every renewal, so the new one carries it.
 */
async function enter(businessId: string): Promise<never> {
  const jar = await cookies();
  const session = await readSession(jar);
  if (!session) redirect(`/api/auth/login?returnTo=${encodeURIComponent("/order")}`);
  const id = businessId.toLowerCase();
  jar.set(BUSINESS_COOKIE, id, businessCookieOptions(oauthConfig.cookieSecure));
  if (membershipsFrom(session.accessToken).get(id)?.has("catering.client") !== true) {
    const renewal = await renewSession(session, Number.MAX_SAFE_INTEGER).catch(() => null);
    if (renewal?.kind === "renewed") await writeSession(jar, jar, renewal.session);
    else redirect(`/api/auth/login?returnTo=${encodeURIComponent("/order")}`);
  }
  redirect("/order");
}

/** "Continue" for an approved client. */
export async function continueAsClient(form: FormData) {
  const businessId = String(form.get("businessId") ?? "");
  if (!BUSINESS_ID.test(businessId)) redirect("/");
  await enter(businessId);
}

/** Asks to join (or accepts an invitation): a client at once with a matching invitation, otherwise a request staff approve. */
export async function joinAction(form: FormData) {
  const slug = String(form.get("slug") ?? "");
  if (!isSlug(slug)) redirect("/");
  const back = `/join/${slug}`;
  const session = await readSession(await cookies());
  if (!session) redirect(`/api/auth/login?returnTo=${encodeURIComponent(back)}`);
  const invite = text(form, "invite", 200);
  const name = text(form, "name", 120);
  if (!name) redirect(`${back}?${invite ? `invite=${encodeURIComponent(invite)}&` : ""}notice=${encodeURIComponent("Enter your name.")}`);
  const joined = await joinCaterer(session.accessToken, slug, { name, company: text(form, "company", 160), phone: text(form, "phone", 40), invite });
  if (!joined.ok) {
    redirect(`${back}?${invite ? `invite=${encodeURIComponent(invite)}&` : ""}notice=${encodeURIComponent(joined.detail.slice(0, 300))}`);
  }
  if (joined.value.login?.status === "active") await enter(joined.value.businessId);
  redirect(back);
}
