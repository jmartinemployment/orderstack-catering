export type PortalThemeMode = "dark" | "light";
export type PortalFontPair = "sora-figtree" | "inter-system" | "playfair-lato";
export type PortalVisibility = "public_anonymous" | "authenticated_client" | "staff_only";

export type PortalModuleType =
  | "hero"
  | "rich_text"
  | "featured_menu"
  | "quote_cta"
  | "order_now_cta"
  | "faq"
  | "contact_card"
  | "allergen_policy"
  | "testimonial_strip";

export interface PortalLink {
  label: string;
  href: string;
}

export interface PortalModule {
  type: PortalModuleType;
  heading?: string | null;
  subheading?: string | null;
  body?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  imageUrl?: string | null;
}

export interface PortalSettings {
  portalTitle: string;
  themeMode: PortalThemeMode;
  primaryHex: string;
  accentHex: string;
  surfaceHex: string;
  fontPair: PortalFontPair;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  headerLinks: PortalLink[];
  footerText?: string | null;
  supportEmail?: string | null;
  supportPhone?: string | null;
  showPoweredBy: boolean;
  updatedAt: string;
}

export interface PortalPage {
  id: string;
  slug: string;
  title: string;
  navOrder: number;
  showInNav: boolean;
  visibility: PortalVisibility;
  modules: PortalModule[];
  published: boolean;
  version: number;
  updatedAt: string;
}

export interface PublicPortalPayload {
  businessId: string;
  businessName: string;
  settings: PortalSettings;
  pages: PortalPage[];
}

export interface PortalAlias {
  host: string;
  kind: string;
  isPrimary: boolean;
  verifiedAt: string | null;
  createdAt: string;
  verificationJson?: string | null;
}

export interface ClientOrderSummary {
  id: string;
  status: string;
  deliverByAt: string;
  guestCount: number;
  venue: string;
  serviceStyle: string;
  totalCents: number;
  balanceCents: number;
  guestToken?: string | null;
}

export interface AdminPortalRecord {
  id: string;
  name: string;
  slug: string;
  createdAt?: string;
}

const SAFE_HEX = /^#[0-9a-f]{6}$/i;

export function safeHex(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return SAFE_HEX.test(trimmed) ? trimmed : fallback;
}

export function safeHref(value: string | null | undefined, fallback = "/portal"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return trimmed;
  } catch {
    // invalid URL
  }
  return fallback;
}
