import { fromLocalInput, toLocalInput } from "@/lib/local-time";

/**
 * Derived clocks (blueprint 1.2). Staff type deliver-by; the other three follow from the location's rules:
 * - driver pickup = deliver-by − the delivery zone's travel minutes (a pickup order has no drive, so it is deliver-by itself)
 * - kitchen ready = driver pickup − the location's loading buffer
 * - serve end = deliver-by + the service style's default serve duration
 * A clock set by hand stays put. A rule the business has not set derives nothing, and that clock is typed by hand. Arithmetic is on
 * real instants in the location's zone, so a daylight-saving change between two clocks is counted correctly.
 */
export interface ClockRules {
  zone: string;
  loadingBufferMinutes: number | null;
  serveMinutes: Record<string, number>;
  travelMinutesByZone: Record<string, number | null>;
}

export type ClockName = "kitchenReadyAt" | "driverPickupAt" | "serveEndAt";
export const DERIVED_CLOCKS: readonly ClockName[] = ["kitchenReadyAt", "driverPickupAt", "serveEndAt"];

export type ClockValues = { kitchenReadyAt: string; driverPickupAt: string; deliverByAt: string; serveEndAt: string };

export type ClockContext = { rules: ClockRules; serviceStyle: string; deliveryZoneId: string | null };

function shift(localInput: string, zone: string, minutes: number): string | null {
  const instant = fromLocalInput(localInput, zone);
  if (!instant) return null;
  return toLocalInput(new Date(new Date(instant).getTime() + minutes * 60_000).toISOString(), zone);
}

function travelMinutes({ rules, serviceStyle, deliveryZoneId }: ClockContext): number | null {
  if (serviceStyle === "pickup") return 0;
  return deliveryZoneId ? (rules.travelMinutesByZone[deliveryZoneId] ?? null) : null;
}

/** What each derived clock would be, given the other clocks as they stand; null where a rule is missing. */
function derivedFor(values: ClockValues, context: ClockContext): Record<ClockName, string | null> {
  const { rules, serviceStyle } = context;
  const travel = travelMinutes(context);
  const serve = rules.serveMinutes[serviceStyle];
  return {
    driverPickupAt: travel === null ? null : shift(values.deliverByAt, rules.zone, -travel),
    kitchenReadyAt:
      rules.loadingBufferMinutes === null || !values.driverPickupAt
        ? null
        : shift(values.driverPickupAt, rules.zone, -rules.loadingBufferMinutes),
    serveEndAt: serve === undefined ? null : shift(values.deliverByAt, rules.zone, serve),
  };
}

/** The clocks after deliver-by, the style or the zone changed: each clock not set by hand follows its rule, in order. */
export function deriveClocks(values: ClockValues, handSet: ReadonlySet<ClockName>, context: ClockContext): ClockValues {
  const next = { ...values };
  for (const name of ["driverPickupAt", "kitchenReadyAt", "serveEndAt"] as const) {
    if (handSet.has(name)) continue;
    const derived = derivedFor(next, context)[name];
    if (derived !== null) next[name] = derived;
  }
  return next;
}

/** A saved clock counts as set by hand when it differs from what its rule derives from the clocks it depends on. */
export function handSetClocks(values: ClockValues, context: ClockContext): ClockName[] {
  const derived = derivedFor(values, context);
  return DERIVED_CLOCKS.filter((name) => values[name] !== "" && derived[name] !== values[name]);
}
