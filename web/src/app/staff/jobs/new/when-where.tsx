"use client";

import { useEffect, useRef, useState } from "react";
import { ClockStrip } from "@/app/staff/clock-strip";
import { CapacityMeter, slotWarnings, type CapacityFigures } from "@/app/staff/capacity-meter";
import type { ClockRules } from "@/lib/clock-rules";
import { fromLocalInput } from "@/lib/local-time";

const field = "h-10 rounded border border-black/10 px-2 dark:border-white/15";

interface Zone {
  id: string;
  name: string;
  feeCents: number;
  minimumSubtotalCents: number;
  postalCodes?: string[] | null;
}

interface Item {
  id: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  unitPriceCents: number;
  leadTimeMinutes: number;
}

const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;

/** The last five-digit ZIP in an address, as the zones keep their codes. */
function zipOf(address: string): string | null {
  const all = address.match(/\b\d{5}\b/g);
  return all ? all[all.length - 1] : null;
}

function lead(minutes: number): string {
  if (minutes % 1440 === 0 && minutes > 2880) return `${minutes / 1440}-day`;
  if (minutes % 60 === 0) return `${minutes / 60}-hour`;
  return `${minutes}-minute`;
}

/**
 * The phone order's "When and where" (Sprint 2.6): a service style segmented control, guests, the address checked against the zones as
 * it is typed, the clocks (staff type only deliver-by), the capacity meter for the chosen date, and the warnings. Warnings never block:
 * "Continue anyway" asks for a short reason, which GeekAPI keeps with revision 1.
 */
export function WhenWhere({
  styles,
  initial,
  zones,
  items,
  rules,
  locationId,
  timeZone,
}: {
  styles: readonly (readonly [string, string])[];
  initial: { serviceStyle: string; guestCount: number; venue: string; deliverByAt: string };
  zones: Zone[];
  items: Item[];
  rules: ClockRules;
  locationId: string;
  timeZone: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const zoneInput = useRef<HTMLInputElement>(null);
  const [style, setStyle] = useState(initial.serviceStyle);
  const [venue, setVenue] = useState(initial.venue);
  const [guests, setGuests] = useState(initial.guestCount);
  const [deliverBy, setDeliverBy] = useState(initial.deliverByAt);
  const [lines, setLines] = useState<{ cateringItemId: string; quantity: number | null; unitPriceCents?: number | null; status?: string }[]>([]);
  const [capacity, setCapacity] = useState<{ date: string; day: CapacityFigures | null; error: string | null } | null>(null);

  const pickup = style === "pickup";
  const zip = zipOf(venue);
  const zone = pickup || !zip ? null : zones.find((z) => (z.postalCodes ?? []).includes(zip)) ?? null;
  const date = deliverBy.slice(0, 10);

  // The clock strip follows the zone through the form's change event, as it does for a zone chosen from a list.
  useEffect(() => {
    zoneInput.current?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [zone?.id]);

  // Follow the lines and deliver-by elsewhere in the form.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const read = () => {
      const data = new FormData(form);
      setDeliverBy(String(data.get("deliverByAt") ?? ""));
      try {
        const parsed = JSON.parse(String(data.get("lines") ?? "[]"));
        setLines(Array.isArray(parsed) ? parsed : []);
      } catch {
        setLines([]);
      }
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
    };
  }, []);

  // The capacity of the chosen date, asked once each time the date changes.
  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let current = true;
    fetch(`/api/capacity?locationId=${encodeURIComponent(locationId)}&date=${date}`, { cache: "no-store" })
      .then(async (response) => {
        if (!current) return;
        if (!response.ok) setCapacity({ date, day: null, error: (await response.text()) || "The capacity could not be read." });
        else setCapacity({ date, day: (await response.json()) as CapacityFigures, error: null });
      })
      .catch(() => current && setCapacity({ date, day: null, error: "The capacity could not be read." }));
    return () => {
      current = false;
    };
  }, [date, locationId]);

  const byId = new Map(items.map((item) => [item.id, item]));
  const deliverUtc = deliverBy ? fromLocalInput(deliverBy, timeZone) : null;
  const warnings: string[] = [];
  if (deliverUtc) {
    // eslint-disable-next-line react-hooks/purity -- the warning is about time left from now; it is recomputed on every edit
    const minutesAhead = (Date.parse(deliverUtc) - Date.now()) / 60000;
    for (const line of lines) {
      const item = byId.get(line.cateringItemId);
      if (item && item.leadTimeMinutes > 0 && minutesAhead < item.leadTimeMinutes) {
        warnings.push(`Inside the ${lead(item.leadTimeMinutes)} lead time for ${item.name}.`);
      }
    }
  }
  const day = capacity && capacity.date === date ? capacity.day : null;
  if (day) {
    if (day.guestCap && day.guests + guests > day.guestCap) warnings.push(`Over the daily guest cap: ${day.guests + guests} of ${day.guestCap} guests.`);
    if (day.jobCap && day.jobs + 1 > day.jobCap) warnings.push(`Over the daily job cap: ${day.jobs + 1} of ${day.jobCap} jobs.`);
    warnings.push(...slotWarnings(day, deliverBy.slice(11, 16)));
  }
  if (!pickup && !zone) warnings.push("Outside the delivery zones.");
  const subtotal = lines.reduce((sum, line) => {
    const item = byId.get(line.cateringItemId);
    if (!item || (line.status && line.status !== "included")) return sum;
    const quantity = line.quantity ?? Math.ceil(Math.max(guests, 1) / Math.max(item.servings ?? 1, 1));
    return sum + quantity * (line.unitPriceCents ?? item.unitPriceCents);
  }, 0);
  if (zone && subtotal < zone.minimumSubtotalCents) warnings.push(`Under the zone minimum of ${money(zone.minimumSubtotalCents)}.`);

  return (
    <div ref={root} className="grid gap-3">
      <fieldset className="flex flex-wrap gap-1" aria-label="Service">
        {styles.map(([value, label]) => (
          <label key={value} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${style === value ? "border-[#0B162A] bg-[#0B162A] text-white" : "border-black/15"}`}>
            <input type="radio" name="serviceStyle" value={value} checked={style === value} onChange={() => setStyle(value)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <label className="grid gap-1 text-sm">
          Guests
          <input name="guestCount" type="number" min={1} required value={guests} onChange={(event) => setGuests(Math.max(1, Number(event.target.value) || 1))} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          {pickup ? "Pickup note (where, or the guest's name)" : "Address"}
          <input name="venue" required value={venue} onChange={(event) => setVenue(event.target.value)} placeholder={pickup ? "Pickup at the counter" : "1200 Brickell Ave, Miami 33131"} className={field} />
          {pickup ? null : (
            <span className="text-xs" role="status">
              {zone
                ? `✓ ${zone.name} · fee ${money(zone.feeCents)} · min ${money(zone.minimumSubtotalCents)}`
                : zip
                  ? `No zone serves ${zip}.`
                  : "Type the address with its ZIP to find the zone."}
            </span>
          )}
        </label>
      </div>
      <input ref={zoneInput} type="hidden" name="deliveryZoneId" value={zone?.id ?? ""} />
      <ClockStrip
        foldable
        rules={rules}
        initialStyle={initial.serviceStyle}
        initialZoneId={null}
        initial={{ kitchenReadyAt: "", driverPickupAt: "", deliverByAt: initial.deliverByAt, serveEndAt: "" }}
      />
      {capacity && capacity.date === date ? (
        capacity.day ? <CapacityMeter label={date} day={capacity.day} /> : <p className="text-sm" role="alert">{capacity.error}</p>
      ) : null}
      {warnings.length > 0 ? (
        <div className="grid gap-2 rounded border border-amber-500 bg-amber-50 p-3 text-sm text-amber-950">
          <ul className="grid gap-1">
            {warnings.map((warning) => <li key={warning}>⚠ {warning}</li>)}
          </ul>
          <label className="grid gap-1">
            Continue anyway: why?
            <input name="overrideReason" required maxLength={500} placeholder="Client confirmed; chef approved the rush" className={`${field} bg-white`} />
          </label>
        </div>
      ) : null}
    </div>
  );
}
