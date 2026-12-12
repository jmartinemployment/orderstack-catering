/**
 * Postal codes (blueprint 1.4), normalized the same way GeekBackend stores them (CateringPostalCodes): trimmed, upper case, spaces
 * collapsed, and a US ZIP+4 ("33131-1234" or "331311234") reduced to its five digits.
 */
export function normalizePostalCode(raw: string | null | undefined): string | null {
  let text = (raw ?? "").trim().replace(/\s+/g, " ").toUpperCase();
  const zip = /^(\d{5})-?\d{4}$/.exec(text);
  if (zip) text = zip[1];
  return /^[A-Z0-9][A-Z0-9 -]{0,10}[A-Z0-9]$/.test(text) ? text : null;
}

/** The one zone serving a postal code at a location, or null. Codes are unique per location, so there is never more than one. */
export function zoneForPostalCode<T extends { postalCodes?: string[] | null }>(zones: T[], code: string | null): T | null {
  if (!code) return null;
  return zones.find((zone) => (zone.postalCodes ?? []).includes(code)) ?? null;
}
