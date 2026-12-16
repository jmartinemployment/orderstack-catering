/**
 * DNN Parent Portal Alias resolution (Sprint 2).
 *
 * Platform wildcard subdomains (*.geek-cater.geekatyourspot.com) and tenant URL slugs (?c= / /join/{slug})
 * are retired. Anonymous buyers reach a caterer exclusively on that caterer's own verified custom domain
 * (e.g. order.xyzcatering.com), passed from proxy.ts to GeekAPI via X-Catering-Portal-Alias.
 * Signed-in staff, SuperUsers, and B2B clients resolve their active portal strictly through GeekOAuth.
 */
export const PORTAL_ALIAS_HEADER = "x-catering-portal-alias";

/** Request headers a client must never forge: proxy.ts strips all of them before forwarding. */
export const CLIENT_TENANT_HEADERS = ["x-catering-host", "x-catering-business", "x-catering-portal-alias"] as const;

/** Lower case, no port, no trailing dot. Null for anything that is not a valid hostname. */
export function canonicalHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const host = raw.trim().toLowerCase().split(":")[0].replace(/\.$/, "");
  return /^[a-z0-9.-]{1,253}$/.test(host) ? host : null;
}

/** A valid business slug: 2 to 42 lowercase letters, digits, or inner hyphens. */
export function isSlug(value: string | null | undefined): value is string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,40}[a-z0-9]$/.test(value);
}

/** Strips every client-supplied tenant header to prevent spoofing. */
export function stripTenantHeaders(source: Headers): Headers {
  const headers = new Headers(source);
  for (const name of CLIENT_TENANT_HEADERS) headers.delete(name);
  return headers;
}
