/**
 * A location's own time (blueprint 1.1). Every time shown and every day a board covers is in the location's IANA time zone. A
 * location with no zone has no local day: nothing assumes one, and its boards ask for the zone instead of showing times.
 * Dates read "Fri Dec 18"; times read "11:30 am"; a time on another day than the board's also shows its date.
 */

/** IANA zones the runtime knows, for the Settings and new-business pickers. */
export function timeZoneChoices(): string[] {
  return Intl.supportedValuesOf("timeZone");
}

export function isTimeZone(zone: string): boolean {
  if (!zone || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone.includes("/") || zone === "UTC";
  } catch {
    return false;
  }
}

function parts(instant: Date, zone: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant)) {
    out[part.type] = part.value;
  }
  return out;
}

/** The local date ("2026-12-18") an instant falls on in the zone. */
export function localDay(iso: string | Date, zone: string): string {
  const p = parts(typeof iso === "string" ? new Date(iso) : iso, zone);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Today's local date in the zone. */
export function todayIn(zone: string): string {
  return localDay(new Date(), zone);
}

/** "2026-12-18T20:00" as typed into a datetime-local input, for an instant in the zone. */
export function toLocalInput(iso: string, zone: string): string {
  const p = parts(new Date(iso), zone);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** The UTC instant (ISO) of a wall-clock time typed for the zone; null when it is not "YYYY-MM-DDTHH:mm". */
export function fromLocalInput(value: string, zone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  // Find the instant whose wall clock in the zone reads `wall`: guess, measure the zone's offset there, correct twice.
  let guess = wall;
  for (let i = 0; i < 3; i++) {
    const p = parts(new Date(guess), zone);
    const seen = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute));
    guess += wall - seen;
  }
  return new Date(guess).toISOString();
}

/** "11:30 am" in the zone. */
export function formatTime(iso: string, zone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" })
    .format(date)
    .replace(" AM", " am")
    .replace(" PM", " pm");
}

/** "Fri Dec 18" for a local date ("2026-12-18"). */
export function formatDay(isoDate: string): string {
  const [year, month, date] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })
    .format(new Date(Date.UTC(year, month - 1, date)))
    .replace(",", "");
}

/** "11:30 am", or "Sat Dec 19, 11:30 am" when the instant is on another local day than <paramref name="boardDay"/>. */
export function formatWhen(iso: string, zone: string, boardDay?: string): string {
  const time = formatTime(iso, zone);
  const day = localDay(iso, zone);
  return boardDay && day !== boardDay ? `${formatDay(day)}, ${time}` : time;
}

/** A location's zone, or null when it has none: the caller then shows {@link TIME_ZONE_MISSING} instead of times. */
export type LocationZones = { zoneOf: (locationId: string) => string | null; first: string | null; missing: string[] };

export function locationZones(locations: { id: string; name: string; timeZone?: string | null }[]): LocationZones {
  const zones = new Map(locations.map((l) => [l.id, l.timeZone && isTimeZone(l.timeZone) ? l.timeZone : null]));
  return {
    zoneOf: (id) => zones.get(id) ?? null,
    first: locations.map((l) => zones.get(l.id)).find((z): z is string => Boolean(z)) ?? null,
    missing: locations.filter((l) => !zones.get(l.id)).map((l) => l.name),
  };
}

export const TIME_ZONE_MISSING = "Set this location's time zone in Settings › Location to see its times.";
