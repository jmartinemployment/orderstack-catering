"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { placeGuestOrder, type GuestOrderState } from "@/app/order/actions";
import { normalizePostalCode, zoneForPostalCode } from "@/lib/postal-codes";

export interface GuestMenuItem {
  id: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  unitPriceCents: number;
}

export interface GuestZone {
  id: string;
  name: string;
  minimumSubtotalCents: number;
  feeCents: number;
  postalCodes?: string[] | null;
}

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const field = "h-11 rounded border border-black/10 px-3";

/**
 * The guest order form (blueprint 1.4), in order: pickup or delivery; the address, checked against the zones as it is typed; date, time
 * and guests; the menu with prices and a running total; contact; Place order. No kitchen, driver or serve clock and no staff words. A
 * refused order keeps every choice on the page, so the cart is never lost.
 */
export function GuestOrderForm({
  locationId,
  items,
  zones,
  today,
}: {
  locationId: string;
  items: GuestMenuItem[];
  zones: GuestZone[];
  today: string;
}) {
  const [state, action, pending] = useActionState<GuestOrderState, FormData>(placeGuestOrder, { error: null });
  const [delivery, setDelivery] = useState(true);
  const [zip, setZip] = useState("");
  const [guests, setGuests] = useState(20);
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [counts, setCounts] = useState<Record<string, string>>({});

  const code = normalizePostalCode(zip);
  const zone = delivery ? zoneForPostalCode(zones, code) : null;
  const guestCount = Number.isInteger(guests) && guests > 0 ? guests : 0;

  const lineCents = (item: GuestMenuItem) => {
    if (item.pricingMode === "per_person") {
      if (!chosen[item.id] || !item.servings || guestCount === 0) return 0;
      return Math.ceil(guestCount / item.servings) * item.unitPriceCents;
    }
    const quantity = Number(counts[item.id] ?? "");
    return Number.isInteger(quantity) && quantity > 0 ? quantity * item.unitPriceCents : 0;
  };
  const subtotal = items.reduce((sum, item) => sum + lineCents(item), 0);
  const fee = zone ? zone.feeCents : 0;
  const total = subtotal + fee;
  const underMinimum = zone !== null && subtotal > 0 && subtotal < zone.minimumSubtotalCents;

  if (state.placed) {
    return (
      <p role="status" className="rounded border border-white/30 px-3 py-2 text-lg">
        Thank you. Your order is in, and we&apos;ll confirm it by phone or email.
      </p>
    );
  }

  return (
    <form action={action} className="grid gap-8">
      <input type="hidden" name="locationId" value={locationId} />
      {state.error ? (
        <p role="alert" className="rounded border border-white/40 bg-white/10 px-3 py-2">
          {state.error} {state.quoteLink ? <Link href="/quote" className="underline">Request a quote</Link> : null}
        </p>
      ) : null}

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-lg font-semibold">Pickup or delivery</legend>
        <div className="flex gap-6">
          <label className="flex items-center gap-2">
            <input type="radio" name="fulfillment" value="delivery" checked={delivery} onChange={() => setDelivery(true)} />
            Delivery
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="fulfillment" value="pickup" checked={!delivery} onChange={() => setDelivery(false)} />
            Pickup
          </label>
        </div>
      </fieldset>

      {delivery ? (
        <fieldset className="grid gap-3">
          <legend className="mb-2 text-lg font-semibold">Address</legend>
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <label className="grid gap-1 text-sm">
              Street address
              <input name="address" autoComplete="street-address" className={field} />
            </label>
            <label className="grid gap-1 text-sm">
              ZIP code
              <input name="postalCode" autoComplete="postal-code" value={zip} onChange={(e) => setZip(e.target.value)} className={field} />
            </label>
          </div>
          {code ? (
            zone ? (
              <p aria-live="polite">
                Delivers here · {money(zone.feeCents)} fee · {money(zone.minimumSubtotalCents)} minimum
              </p>
            ) : (
              <p aria-live="polite">
                We don&apos;t deliver to that ZIP yet. Choose pickup or <Link href="/quote" className="underline">request a quote</Link>.
              </p>
            )
          ) : null}
        </fieldset>
      ) : null}

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-lg font-semibold">When, and for how many</legend>
        <label className="grid gap-1 text-sm">
          Date
          <input name="date" type="date" min={today} required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          {delivery ? "Delivery time" : "Pickup time"}
          <input name="time" type="time" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Guests
          <input
            name="guestCount"
            type="number"
            min={1}
            required
            value={guests || ""}
            onChange={(e) => setGuests(Number(e.target.value))}
            className={field}
          />
        </label>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-lg font-semibold">Menu</legend>
        {items.length === 0 ? <p>The menu is not available right now.</p> : null}
        <ul className="grid gap-2">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-2">
              {item.pricingMode === "per_person" ? (
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name={`per-${item.id}`}
                    checked={!!chosen[item.id]}
                    onChange={(e) => setChosen({ ...chosen, [item.id]: e.target.checked })}
                  />
                  <span>
                    {item.name}
                    <span className="block text-sm opacity-80">
                      {money(item.unitPriceCents)} each, serves {item.servings ?? 1}
                    </span>
                  </span>
                </label>
              ) : (
                <label className="flex items-center gap-3">
                  <input
                    name={`fixed-${item.id}`}
                    inputMode="numeric"
                    placeholder="0"
                    value={counts[item.id] ?? ""}
                    onChange={(e) => setCounts({ ...counts, [item.id]: e.target.value })}
                    className="h-10 w-16 rounded border border-black/10 px-2"
                    aria-label={`How many ${item.name}`}
                  />
                  <span>
                    {item.name}
                    <span className="block text-sm opacity-80">{money(item.unitPriceCents)} each</span>
                  </span>
                </label>
              )}
              <span className="tabular-nums">{lineCents(item) ? money(lineCents(item)) : ""}</span>
            </li>
          ))}
        </ul>
        <dl className="grid justify-end gap-1 text-right tabular-nums">
          <div className="flex justify-end gap-4"><dt>Food</dt><dd>{money(subtotal)}</dd></div>
          {zone ? <div className="flex justify-end gap-4"><dt>Delivery fee</dt><dd>{money(fee)}</dd></div> : null}
          <div className="flex justify-end gap-4 text-lg font-semibold"><dt>Total before tax</dt><dd>{money(total)}</dd></div>
          {guestCount > 0 && subtotal > 0 ? (
            <div className="flex justify-end gap-4 text-sm"><dt>Per guest</dt><dd>{money(Math.round(total / guestCount))}</dd></div>
          ) : null}
        </dl>
        {underMinimum ? <p>Delivery here needs at least {money(zone!.minimumSubtotalCents)} of food.</p> : null}
      </fieldset>

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-lg font-semibold">Contact</legend>
        <label className="grid gap-1 text-sm">
          Name
          <input name="contactName" autoComplete="name" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Phone
          <input name="contactPhone" type="tel" autoComplete="tel" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Email
          <input name="contactEmail" type="email" autoComplete="email" className={field} />
        </label>
      </fieldset>

      <button type="submit" disabled={pending} className="btn btn-primary w-fit">
        {pending ? "Placing your order…" : "Place order"}
      </button>
    </form>
  );
}
