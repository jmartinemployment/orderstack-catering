/**
 * Naming a business on the one Geek-Cater site. Signed in, the business is the person's own (their membership). A link a guest opens
 * from an email (a proposal, an order) names it with ?c={slug}; the proxy remembers that slug in a cookie for the pages the link leads
 * to, removes any tenant header a client sends, and sets this one to the business's platform host {slug}.geek-cater.geekatyourspot.com.
 * GeekAPI resolves the business from it through the host table and answers 404 for one it does not know. No Next.js imports, so the
 * proxy and pages share it.
 */
export const GUEST_HOST_HEADER = "x-catering-host";
export const PLATFORM_GUEST_SUFFIX = ".geek-cater.geekatyourspot.com";

/** Request headers a client must never choose: the proxy deletes them before setting its own. */
export const CLIENT_TENANT_HEADERS = ["x-catering-host", "x-catering-business"];

/** Lower case, no port, no trailing dot. Null for anything that is not a host name. */
export function canonicalHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const host = raw.trim().toLowerCase().split(":")[0].replace(/\.$/, "");
  return /^[a-z0-9.-]{1,253}$/.test(host) ? host : null;
}

/**
 * The host the guest pages resolve the business from. In development, {slug}.localhost stands for the platform host
 * {slug}.geek-cater.geekatyourspot.com, so a business can be opened locally; nothing else is translated.
 */
export function guestHostFor(host: string, development: boolean): string {
  if (development && host.endsWith(".localhost")) return `${host.slice(0, -".localhost".length)}${PLATFORM_GUEST_SUFFIX}`;
  return host;
}

/** The cookie that remembers the business an emailed link named, for the pages that link leads to. */
export const GUEST_SLUG_COOKIE = "gc_c";

/** A business slug as GeekAPI makes them: 2 to 42 lower case letters, digits, or inner hyphens. */
export function isSlug(value: string | null | undefined): value is string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,40}[a-z0-9]$/.test(value);
}

/** The platform host the host table holds for a slug. */
export function slugHost(slug: string): string {
  return `${slug}${PLATFORM_GUEST_SUFFIX}`;
}
