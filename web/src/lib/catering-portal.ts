import "server-only";
import { headers } from "next/headers";
import { businessHeader } from "@/lib/active-business";
import type { CateringResult } from "@/lib/catering-api";
import { oauthConfig } from "@/lib/env";
import { PORTAL_ALIAS_HEADER } from "@/lib/portal-alias";
import type {
  AdminPortalRecord,
  ClientOrderSummary,
  PortalAlias,
  PortalModule,
  PortalPage,
  PortalSettings,
  PortalVisibility,
  PublicPortalPayload,
} from "@/lib/portal-types";
import { sampleOn } from "@/lib/sample-mode";

const DEMO_PORTAL: PublicPortalPayload = {
  businessId: "00000000-0000-0000-0000-000000000001",
  businessName: "Brickell Table Catering",
  settings: {
    portalTitle: "Brickell Table Catering",
    themeMode: "dark",
    primaryHex: "#0B162A",
    accentHex: "#C83803",
    surfaceHex: "#132340",
    fontPair: "sora-figtree",
    logoUrl: null,
    faviconUrl: null,
    headerLinks: [],
    footerText: "Corporate lunches, boardroom dining, and special events across Greater Miami.",
    supportEmail: "events@brickelltable.example",
    supportPhone: "(305) 555-0192",
    showPoweredBy: false,
    updatedAt: new Date().toISOString(),
  },
  pages: [
    {
      id: "demo-home",
      slug: "home",
      title: "Home",
      navOrder: 0,
      showInNav: true,
      visibility: "public_anonymous",
      published: true,
      version: 1,
      updatedAt: new Date().toISOString(),
      modules: [
        {
          type: "hero",
          heading: "Brickell Table Catering",
          subheading: "Curated hot and cold catering trays delivered on time for teams, boardrooms, and celebrations.",
          ctaLabel: "Order Online",
          ctaHref: "/order",
        },
        {
          type: "featured_menu",
          heading: "Chef-Crafted Corporate Packages",
          subheading: "Seasonal Mediterranean, Latin-fusion, and allergen-labeled boxed lunches prepared fresh daily.",
        },
        {
          type: "quote_cta",
          heading: "Planning an executive summit or wedding?",
          subheading: "Tell us your date and guest count to receive an interactive white-label proposal.",
          ctaLabel: "Request a Quote",
          ctaHref: "/quote",
        },
      ],
    },
    {
      id: "demo-policies",
      slug: "policies",
      title: "Allergens & Policies",
      navOrder: 4,
      showInNav: true,
      visibility: "public_anonymous",
      published: true,
      version: 1,
      updatedAt: new Date().toISOString(),
      modules: [
        {
          type: "allergen_policy",
          heading: "Allergen Transparency & HACCP Care",
          body: "Every tray is labeled with US major allergens and tracked with kitchen and delivery temperature checks.",
        },
        {
          type: "contact_card",
          heading: "Talk with our event planners",
          body: "Need custom vegetarian, halal, or gluten-free menus? Reach out before your event date.",
        },
      ],
    },
  ],
};

async function apiRequest<T>(
  path: string,
  accessToken: string | null,
  init?: RequestInit,
  includeBusinessHeader = true,
): Promise<CateringResult<T>> {
  const apiBase = oauthConfig.geekApiUrl;
  const reqHeaders = await headers();
  const alias = reqHeaders.get(PORTAL_ALIAS_HEADER);
  const outHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(alias ? { [PORTAL_ALIAS_HEADER]: alias } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(accessToken && includeBusinessHeader ? await businessHeader(accessToken) : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (init?.body && !outHeaders["Content-Type"]) outHeaders["Content-Type"] = "application/json";

  try {
    const res = await fetch(`${apiBase}${path}`, { ...init, headers: outHeaders, cache: "no-store" });
    if (!res.ok) {
      return { ok: false, status: res.status, detail: (await res.text()).slice(0, 300) || res.statusText };
    }
    return { ok: true, value: (await res.json()) as T };
  } catch {
    return { ok: false, status: 503, detail: "Could not reach the catering service." };
  }
}

export async function getPublicPortal(accessToken: string | null): Promise<CateringResult<PublicPortalPayload>> {
  if (await sampleOn()) return { ok: true, value: DEMO_PORTAL };
  return apiRequest<PublicPortalPayload>("/api/catering/public/portal", accessToken);
}

export async function getPortalSettings(accessToken: string): Promise<CateringResult<PortalSettings>> {
  if (await sampleOn()) return { ok: true, value: DEMO_PORTAL.settings };
  return apiRequest<PortalSettings>("/api/catering/portal/settings", accessToken);
}

export async function savePortalSettings(
  accessToken: string,
  payload: Omit<PortalSettings, "updatedAt">,
): Promise<CateringResult<PortalSettings>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not save live portal settings." };
  return apiRequest<PortalSettings>("/api/catering/portal/settings", accessToken, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function listPortalPages(accessToken: string): Promise<CateringResult<PortalPage[]>> {
  if (await sampleOn()) return { ok: true, value: DEMO_PORTAL.pages };
  return apiRequest<PortalPage[]>("/api/catering/portal/pages", accessToken);
}

export async function createPortalPage(
  accessToken: string,
  payload: {
    slug: string;
    title: string;
    navOrder: number;
    showInNav: boolean;
    visibility: PortalVisibility;
    modules: PortalModule[];
    published: boolean;
  },
): Promise<CateringResult<PortalPage>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not save portal pages." };
  return apiRequest<PortalPage>("/api/catering/portal/pages", accessToken, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePortalPage(
  accessToken: string,
  id: string,
  version: number,
  payload: {
    slug: string;
    title: string;
    navOrder: number;
    showInNav: boolean;
    visibility: PortalVisibility;
    modules: PortalModule[];
    published: boolean;
  },
): Promise<CateringResult<PortalPage>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not save portal pages." };
  return apiRequest<PortalPage>(`/api/catering/portal/pages/${id}`, accessToken, {
    method: "PUT",
    headers: { "If-Match": String(version) },
    body: JSON.stringify(payload),
  });
}

export async function deletePortalPage(accessToken: string, id: string): Promise<CateringResult<boolean>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not delete portal pages." };
  return apiRequest<boolean>(`/api/catering/portal/pages/${id}`, accessToken, { method: "DELETE" });
}

export async function listPortalAliases(accessToken: string, businessId: string): Promise<CateringResult<PortalAlias[]>> {
  if (await sampleOn()) {
    return {
      ok: true,
      value: [
        {
          host: "order.brickelltable.example",
          kind: "custom",
          isPrimary: true,
          verifiedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
      ],
    };
  }
  return apiRequest<PortalAlias[]>(`/api/catering/businesses/${businessId}/aliases`, accessToken);
}

export async function addPortalAlias(
  accessToken: string,
  businessId: string,
  host: string,
  isPrimary = true,
): Promise<CateringResult<PortalAlias>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not add custom domains." };
  return apiRequest<PortalAlias>(`/api/catering/businesses/${businessId}/aliases`, accessToken, {
    method: "POST",
    body: JSON.stringify({ host, isPrimary }),
  });
}

export async function verifyPortalAlias(
  accessToken: string,
  businessId: string,
  host: string,
): Promise<CateringResult<PortalAlias>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode cannot verify DNS records." };
  return apiRequest<PortalAlias>(
    `/api/catering/businesses/${businessId}/aliases/${encodeURIComponent(host)}/verify`,
    accessToken,
    { method: "POST" },
  );
}

export async function deletePortalAlias(
  accessToken: string,
  businessId: string,
  host: string,
): Promise<CateringResult<boolean>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode cannot remove domains." };
  return apiRequest<boolean>(
    `/api/catering/businesses/${businessId}/aliases/${encodeURIComponent(host)}`,
    accessToken,
    { method: "DELETE" },
  );
}

export async function listAllPortals(accessToken: string): Promise<CateringResult<AdminPortalRecord[]>> {
  return apiRequest<AdminPortalRecord[]>("/api/catering/businesses", accessToken, undefined, false);
}

export async function provisionPortal(
  accessToken: string,
  payload: {
    name: string;
    slug: string;
    locationName: string;
    timeZone: string;
    ownerEmail?: string | null;
  },
): Promise<CateringResult<{ business: { id: string; name: string; slug: string }; inviteToken?: string | null }>> {
  return apiRequest("/api/catering/businesses", accessToken, {
    method: "POST",
    body: JSON.stringify(payload),
  }, false);
}

export async function listClientOrders(accessToken: string): Promise<CateringResult<ClientOrderSummary[]>> {
  if (await sampleOn()) {
    return {
      ok: true,
      value: [
        {
          id: "demo-order-1",
          status: "confirmed",
          deliverByAt: new Date(Date.now() + 86_400_000 * 2).toISOString(),
          guestCount: 35,
          venue: "Brickell Bay Tower, Suite 1400",
          serviceStyle: "drop_off",
          totalCents: 78500,
          balanceCents: 0,
          guestToken: null,
        },
      ],
    };
  }
  return apiRequest<ClientOrderSummary[]>("/api/catering/client/orders", accessToken);
}
