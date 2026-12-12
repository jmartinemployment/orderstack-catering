/**
 * Guest hosts (P1.3). Each business is served at {slug}.geek-cater.geekatyourspot.com through one wildcard domain. The proxy removes
 * any tenant header a client sends, then sets this one from the verified Host; GeekAPI resolves the business from it through the host
 * table and answers 404 for a host it does not know. No Next.js imports, so the proxy and pages share it.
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
