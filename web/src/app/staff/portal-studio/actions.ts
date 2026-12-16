"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { activeBusiness } from "@/lib/active-business";
import {
  addPortalAlias,
  createPortalPage,
  deletePortalAlias,
  deletePortalPage,
  savePortalSettings,
  updatePortalPage,
  verifyPortalAlias,
} from "@/lib/catering-portal";
import type { PortalFontPair, PortalModule, PortalModuleType, PortalThemeMode, PortalVisibility } from "@/lib/portal-types";
import { readSession } from "@/lib/session";

function back(tab: string, message: string): never {
  redirect(`/portal-studio?tab=${encodeURIComponent(tab)}&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function requireToken(tab: string): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) back(tab, "Sign in again to manage Portal Studio.");
  return session.accessToken;
}

export async function saveSkinAction(form: FormData) {
  const token = await requireToken("skin");
  const saved = await savePortalSettings(token, {
    portalTitle: String(form.get("portalTitle") ?? "").trim(),
    themeMode: (String(form.get("themeMode") ?? "dark") === "light" ? "light" : "dark") as PortalThemeMode,
    primaryHex: String(form.get("primaryHex") ?? "#0B162A").trim(),
    accentHex: String(form.get("accentHex") ?? "#C83803").trim(),
    surfaceHex: String(form.get("surfaceHex") ?? "#132340").trim(),
    fontPair: (String(form.get("fontPair") ?? "sora-figtree") as PortalFontPair),
    logoUrl: String(form.get("logoUrl") ?? "").trim() || null,
    faviconUrl: String(form.get("faviconUrl") ?? "").trim() || null,
    headerLinks: [],
    footerText: String(form.get("footerText") ?? "").trim() || null,
    supportEmail: String(form.get("supportEmail") ?? "").trim() || null,
    supportPhone: String(form.get("supportPhone") ?? "").trim() || null,
    showPoweredBy: form.get("showPoweredBy") === "on",
  });
  if (!saved.ok) back("skin", saved.detail);
  back("skin", "Portal skin and branding saved.");
}

export async function addAliasAction(form: FormData) {
  const token = await requireToken("domain");
  const businessId = await activeBusiness(token);
  if (!businessId) back("domain", "Select an active portal first.");
  const host = String(form.get("host") ?? "").trim().toLowerCase();
  if (!host) back("domain", "Enter a custom domain such as order.xyzcatering.com.");
  const added = await addPortalAlias(token, businessId, host, true);
  if (!added.ok) back("domain", added.detail);
  back("domain", `Added custom domain ${added.value.host}. Point DNS and click Verify.`);
}

export async function verifyAliasAction(form: FormData) {
  const token = await requireToken("domain");
  const businessId = await activeBusiness(token);
  if (!businessId) back("domain", "Select an active portal first.");
  const host = String(form.get("host") ?? "").trim();
  const res = await verifyPortalAlias(token, businessId, host);
  if (!res.ok) back("domain", res.detail);
  back("domain", res.value.verifiedAt ? `${res.value.host} is verified and live.` : `DNS for ${res.value.host} is still pending verification.`);
}

export async function deleteAliasAction(form: FormData) {
  const token = await requireToken("domain");
  const businessId = await activeBusiness(token);
  if (!businessId) back("domain", "Select an active portal first.");
  const host = String(form.get("host") ?? "").trim();
  const res = await deletePortalAlias(token, businessId, host);
  if (!res.ok) back("domain", res.detail);
  back("domain", `Removed domain ${host}.`);
}

export async function savePageAction(form: FormData) {
  const token = await requireToken("pages");
  const id = String(form.get("id") ?? "").trim();
  const version = Number(form.get("version") ?? 0);
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const title = String(form.get("title") ?? "").trim();
  const navOrder = Number(form.get("navOrder") ?? 10);
  const showInNav = form.get("showInNav") === "on";
  const published = form.get("published") === "on";
  const visibility = (String(form.get("visibility") ?? "public_anonymous") as PortalVisibility);
  const moduleType = (String(form.get("moduleType") ?? "rich_text") as PortalModuleType);
  const heading = String(form.get("heading") ?? "").trim() || null;
  const subheading = String(form.get("subheading") ?? "").trim() || null;
  const body = String(form.get("body") ?? "").trim() || null;
  const ctaLabel = String(form.get("ctaLabel") ?? "").trim() || null;
  const ctaHref = String(form.get("ctaHref") ?? "").trim() || null;

  const modules: PortalModule[] = [{ type: moduleType, heading, subheading, body, ctaLabel, ctaHref }];
  const payload = { slug, title, navOrder: Number.isNaN(navOrder) ? 10 : navOrder, showInNav, visibility, modules, published };

  const res = id
    ? await updatePortalPage(token, id, version, payload)
    : await createPortalPage(token, payload);
  if (!res.ok) back("pages", res.detail);
  back("pages", `Saved portal page "${res.value.title}" (/page/${res.value.slug}).`);
}

export async function deletePageAction(form: FormData) {
  const token = await requireToken("pages");
  const id = String(form.get("id") ?? "").trim();
  if (!id) back("pages", "Page ID is missing.");
  const res = await deletePortalPage(token, id);
  if (!res.ok) back("pages", res.detail);
  back("pages", "Portal page deleted.");
}
