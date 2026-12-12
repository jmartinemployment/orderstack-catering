"use server";

import { isTimeZone } from "@/lib/local-time";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BUSINESS_COOKIE, businessCookieOptions, membershipsFrom } from "@/lib/active-business";
import { createBusiness } from "@/lib/catering-businesses";
import { oauthConfig } from "@/lib/env";
import { refreshSession } from "@/lib/oauth-client";
import { readSession, writeSession } from "@/lib/session";

function notice(path: string, message: string): never {
  redirect(`${path}?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

/**
 * Creates the business (GeekAPI records the creator as catering.admin in GeekOAuth), then renews the token at once so the new
 * catering_membership claim is in the session without waiting for the 15-minute renewal, and makes the new business the active one.
 */
export async function createBusinessAction(form: FormData) {
  const store = await cookies();
  const session = await readSession(store);
  if (!session) notice("/businesses/new", "The staff session is missing. Sign in again.");

  const name = String(form.get("name") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const locationName = String(form.get("locationName") ?? "").trim();
  const timeZone = String(form.get("timeZone") ?? "").trim();
  if (!isTimeZone(timeZone)) notice("/businesses/new", "Choose the location's time zone.");
  if (!name || !slug || !locationName) notice("/businesses/new", "The business name, its web address, and its first location are all required.");

  const created = await createBusiness(session.accessToken, { name, slug, locationName, timeZone });
  if (!created.ok) notice("/businesses/new", `GeekAPI refused the business (${created.status}): ${created.detail}`);

  const renewed = await refreshSession(session);
  await writeSession(store, store, renewed);
  const id = created.value.business.id.toLowerCase();
  store.set(BUSINESS_COOKIE, id, businessCookieOptions(oauthConfig.cookieSecure));
  if (!membershipsFrom(renewed.accessToken).has(id)) {
    notice("/dashboard", `Created ${created.value.business.name}. It appears here at your next sign-in.`);
  }
  redirect("/dashboard");
}

/** The business switcher: only a business the token holds can be picked; GeekAPI checks it again on every request. */
export async function chooseBusiness(form: FormData) {
  const store = await cookies();
  const session = await readSession(store);
  const id = String(form.get("businessId") ?? "").toLowerCase();
  if (session && membershipsFrom(session.accessToken).has(id)) {
    store.set(BUSINESS_COOKIE, id, businessCookieOptions(oauthConfig.cookieSecure));
  }
  redirect("/dashboard");
}
