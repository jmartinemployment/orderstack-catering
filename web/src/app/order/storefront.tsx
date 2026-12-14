"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { checkHouseCode, finishPayment, loadSlots, placeCheckout, sendHouseCode, type CheckoutResult } from "@/app/order/actions";
import { GuestCard } from "@/app/order/guest-card";
import { choicesFor, choiceText, choosePrompt, priceChange, type ChoiceGroup, type LinePick } from "@/lib/choices";
import type { CheckoutAnswer, GuestSlot, GuestSlotDay, GuestSpecialMenu } from "@/lib/catering-public";
import { formatDay, formatTime, localDay } from "@/lib/local-time";
import { normalizePostalCode, zoneForPostalCode } from "@/lib/postal-codes";

export interface StorefrontItem {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  photoUrl: string | null;
  dietaryTags: string[];
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  unitPriceCents: number;
  leadTimeMinutes: number;
  minQty: number | null;
  maxQty: number | null;
  choiceGroups: ChoiceGroup[];
  /** On the default storefront; an item that is not appears only through a special menu. */
  onStorefront: boolean;
}

/**
 * The items a guest can order on a day (Sprint 5.8, as GeekAPI decides it): through a special menu's link, that menu's items on its
 * dates; otherwise the storefront's items plus every add menu's on that day, or only a replace menu's items on its days.
 */
function offeredOn(items: StorefrontItem[], specials: GuestSpecialMenu[], menu: GuestSpecialMenu | null, date: string): Set<string> {
  if (menu) return new Set(date && (date < menu.startsOn || date > menu.endsOn) ? [] : menu.itemIds);
  const on = date ? specials.filter((m) => m.startsOn <= date && date <= m.endsOn) : [];
  const replace = on.find((m) => m.mode === "replace");
  if (replace) return new Set(replace.itemIds);
  const offered = new Set(items.filter((i) => i.onStorefront).map((i) => i.id));
  for (const add of on) add.itemIds.forEach((id) => offered.add(id));
  return offered;
}

export interface StorefrontZone {
  id: string;
  name: string;
  minimumSubtotalCents: number;
  feeCents: number;
  postalCodes: string[];
}

interface CartLine {
  itemId: string;
  quantity: number;
  picks: LinePick[];
}

/** Where an "Order again" starts: the earlier order's service, place, guests and cart, a week later. */
export interface StorefrontStart {
  delivery: boolean;
  address: string;
  zip: string;
  date: string;
  time: string;
  guests: number;
  cart: CartLine[];
  againNumber: string;
}

/** The portal: the signed-in client ordering as their own account. */
export interface StorefrontClient {
  name: string;
  email: string;
  phone: string | null;
  /** Their account's name. */
  company: string | null;
  /** A house account: pays on invoice, no code needed. */
  payLater: boolean;
}

type Step = "where" | "menu" | "checkout" | "pay";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const field = "h-11 w-full rounded border border-[var(--guest-line)] bg-[var(--guest-field)] px-3 text-[var(--guest-fg)]";
const primary = "inline-flex h-11 items-center justify-center rounded bg-[var(--tenant-accent)] px-5 font-semibold text-[var(--tenant-on-accent)] hover:bg-[var(--tenant-accent-hover)] disabled:opacity-50";
const secondary = "inline-flex h-11 items-center justify-center rounded border border-[var(--guest-line)] px-4 font-semibold";
const DIETARY: Record<string, string> = { vegetarian: "Vegetarian", vegan: "Vegan", gluten_free: "Gluten-free", dairy_free: "Dairy-free", nut_free: "Nut-free", halal: "Halal", kosher: "Kosher" };

/** "24 hours" or "2 days", for a notice in the guest's words. */
function notice(minutes: number): string {
  if (minutes % 1440 === 0 && minutes >= 2880) return `${minutes / 1440} days'`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "1 hour's" : `${hours} hours'`;
}

/**
 * The storefront (blueprint Sprint 5.4–5.6), in three steps on one page: when and where, the menu and cart, then checkout and payment.
 * A closed time says why. Changing step 1 re-checks the cart and marks what no longer fits with its reason; nothing is removed
 * silently. Card payment holds the slot while the guest pays; a house account can pay on invoice after a code emailed to it.
 */
export function Storefront({
  locationId,
  timeZone,
  today,
  styles,
  leadHours,
  cardPayments,
  businessName,
  items,
  zones,
  start,
  menu,
  specials,
  client = null,
}: {
  client?: StorefrontClient | null;
  locationId: string;
  timeZone: string;
  today: string;
  styles: string[];
  leadHours: number;
  cardPayments: boolean;
  businessName: string;
  items: StorefrontItem[];
  zones: StorefrontZone[];
  start: StorefrontStart | null;
  menu: GuestSpecialMenu | null;
  specials: GuestSpecialMenu[];
}) {
  const router = useRouter();
  const deliveryOnline = styles.includes("drop_off");
  const pickupOnline = styles.includes("pickup");
  const [step, setStep] = useState<Step>(start ? "menu" : "where");
  const [browsing, setBrowsing] = useState(false);
  const [delivery, setDelivery] = useState(start ? start.delivery : deliveryOnline);
  const [address, setAddress] = useState(start?.address ?? "");
  const [zip, setZip] = useState(start?.zip ?? "");
  const [date, setDate] = useState(start?.date ?? "");
  const [slotDay, setSlotDay] = useState<GuestSlotDay | null>(null);
  const [slotMessage, setSlotMessage] = useState<string | null>(null);
  // Bumped to read the day's slots again after a time filled up while the guest was checking out.
  const [reload, setReload] = useState(0);
  const [slot, setSlot] = useState<GuestSlot | null>(null);
  // A time to take again when the new day's slots arrive (Order again, or a slot chosen before the day or service changed).
  const wanted = useRef<string | null>(start?.time ?? null);
  // Minutes from now to the chosen slot, measured when it is chosen (for each item's own notice).
  const [minutesAhead, setMinutesAhead] = useState<number | null>(null);
  const [guests, setGuests] = useState(start?.guests ?? 20);
  const [cart, setCart] = useState<CartLine[]>(start?.cart.filter((line) => items.some((i) => i.id === line.itemId)) ?? []);
  const [category, setCategory] = useState("");
  const [picking, setPicking] = useState<string | null>(null);

  const code = normalizePostalCode(zip);
  const zone = delivery ? zoneForPostalCode(zones, code) : null;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const unitOf = (line: CartLine) => {
    const item = byId.get(line.itemId);
    return item ? item.unitPriceCents + priceChange(choicesFor(item.choiceGroups, line.picks)) : 0;
  };
  const food = cart.reduce((sum, line) => sum + line.quantity * unitOf(line), 0);
  const serves = cart.reduce((sum, line) => {
    const item = byId.get(line.itemId);
    return item?.pricingMode === "per_person" ? sum + line.quantity * (item.servings ?? 1) : sum;
  }, 0);
  const servesKnown = cart.some((line) => byId.get(line.itemId)?.pricingMode === "per_person");
  const fee = zone?.feeCents ?? 0;
  const underMinimum = zone !== null && food > 0 && food < zone.minimumSubtotalCents;

  // Sprint 5.8: what is on the menu for the chosen day.
  const offered = offeredOn(items, specials, menu, slot ? date : "");

  /** Why an item cannot be had at the chosen time: off that day's menu, or inside its own notice. Null when it can. */
  const unavailable = (item: StorefrontItem) =>
    !offered.has(item.id) ? "Not on the menu that day"
      : minutesAhead !== null && item.leadTimeMinutes > 0 && minutesAhead < item.leadTimeMinutes ? `Needs ${notice(item.leadTimeMinutes)} notice` : null;

  // The day's slots, asked once each time the guest changes the date or the service (5.2).
  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let current = true;
    loadSlots(locationId, date, delivery, 0, menu?.slug ?? null).then((result) => {
      if (!current) return;
      if (!result.ok) {
        setSlotDay(null);
        setSlotMessage(result.message);
        return;
      }
      setSlotMessage(null);
      setSlotDay(result.day);
      if (wanted.current) {
        const again = result.day.slots.find((s) => s.time === wanted.current && s.open) ?? null;
        setSlot(again);
        setMinutesAhead(again ? (Date.parse(again.startsAt) - Date.now()) / 60000 : null);
        wanted.current = null;
      }
    });
    return () => {
      current = false;
    };
  }, [date, delivery, locationId, reload, menu]);

  const choose = (s: GuestSlot) => {
    setSlot(s);
    setMinutesAhead((Date.parse(s.startsAt) - Date.now()) / 60000);
  };

  const whenWhereReady = slot !== null && guests > 0 && (!delivery || (address.trim() !== "" && zone !== null));
  const summary = slot
    ? `${delivery ? "Delivery" : "Pickup"} · ${formatDay(date)} · ${formatTime(slot.startsAt, timeZone)} · ${guests} guests`
    : "Browsing the menu · choose when at checkout";
  const orderBy = slotDay?.orderBy ? `Order by ${formatDay(localDay(slotDay.orderBy, timeZone))} ${formatTime(slotDay.orderBy, timeZone)} to keep ${formatDay(date)}${slot ? ` ${formatTime(slot.startsAt, timeZone)}` : ""}.` : null;

  const add = (item: StorefrontItem, picks: LinePick[]) => {
    const quantity = item.pricingMode === "per_person"
      ? Math.max(item.minQty ?? 1, Math.ceil(Math.max(guests, 1) / Math.max(item.servings ?? 1, 1)))
      : Math.max(item.minQty ?? 1, 1);
    setCart([...cart.filter((line) => line.itemId !== item.id), { itemId: item.id, quantity, picks }]);
    setPicking(null);
  };
  const setQuantity = (itemId: string, quantity: number) =>
    setCart(quantity <= 0 ? cart.filter((line) => line.itemId !== itemId) : cart.map((line) => (line.itemId === itemId ? { ...line, quantity } : line)));

  const categories = [...new Set(items.map((i) => i.category).filter((c): c is string => !!c))];
  const shown = (category ? items.filter((i) => i.category === category) : items).filter((i) => offered.has(i.id));
  const blockedLines = cart.filter((line) => { const item = byId.get(line.itemId); return item ? unavailable(item) !== null : false; });

  if (!deliveryOnline && !pickupOnline) {
    return <p role="status">Orders here are arranged by quote. <Link href="/quote" className="underline">Request a quote</Link> and we&apos;ll be in touch.</p>;
  }

  const whenWhere = (
    <WhenWhere
      deliveryOnline={deliveryOnline}
      pickupOnline={pickupOnline}
      delivery={delivery}
      setDelivery={(d) => { setDelivery(d); if (slot) wanted.current = slot.time; setSlot(null); }}
      address={address}
      setAddress={setAddress}
      zip={zip}
      setZip={setZip}
      zone={zone}
      code={code}
      today={menu && menu.startsOn > today ? menu.startsOn : today}
      lastDay={menu?.endsOn ?? null}
      date={date}
      setDate={(d) => { setDate(d); if (slot) wanted.current = slot.time; setSlot(null); setSlotDay(null); }}
      slotDay={slotDay}
      slotMessage={slotMessage}
      slot={slot}
      choose={choose}
      timeZone={timeZone}
      guests={guests}
      setGuests={setGuests}
    />
  );

  return (
    <div className="grid gap-6">
      {menu ? (
        <p className="rounded border border-[var(--guest-line)] bg-[var(--guest-card)] px-3 py-2">
          <strong>{menu.name}</strong> · offered {menu.dates}. <Link href="/order" className="underline">See the everyday menu</Link>
        </p>
      ) : null}
      {start ? <p className="rounded border border-[var(--guest-line)] bg-[var(--guest-card)] px-3 py-2 text-sm">Ordering again from order {start.againNumber}: the same cart, one week later. Check the time and the menu below.</p> : null}
      <ol className="flex gap-4 text-sm font-semibold" aria-label="Steps">
        {(["where", "menu", "checkout"] as const).map((s, i) => (
          <li key={s} aria-current={step === s || (s === "checkout" && step === "pay") ? "step" : undefined}
            className={step === s || (s === "checkout" && step === "pay") ? "underline decoration-[var(--tenant-accent)] decoration-2 underline-offset-4" : "text-[var(--guest-muted)]"}>
            {i + 1} {s === "where" ? "When and where" : s === "menu" ? "Menu" : "Checkout"}
          </li>
        ))}
      </ol>

      {step === "where" ? (
        <section className="grid gap-5" aria-label="When and where">
          {whenWhere}
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className={primary} disabled={!whenWhereReady} onClick={() => { setBrowsing(false); setStep("menu"); }}>See the menu</button>
            <button type="button" className="font-semibold underline" onClick={() => { setBrowsing(true); setStep("menu"); }}>or browse first ▸</button>
          </div>
          <p className="text-sm text-[var(--guest-muted)]">Orders need {notice(leadHours * 60)} notice. Want a buffet, plated service or staff on site? <Link href="/quote" className="underline">Request a quote</Link>.</p>
        </section>
      ) : null}

      {step === "menu" ? (
        <section className="grid gap-4" aria-label="Menu">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--guest-line)] bg-[var(--guest-card)] px-3 py-2">
            <span className="font-semibold">{summary}</span>
            <button type="button" className="font-semibold underline" onClick={() => setStep("where")}>Edit</button>
          </div>
          <p className="text-sm">
            {zone ? `Min ${money(zone.minimumSubtotalCents)} · fee ${money(zone.feeCents)} · ` : ""}order {leadHours} h ahead
            {orderBy ? ` · ${orderBy}` : ""}
          </p>
          {categories.length > 1 ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Categories">
              {["", ...categories].map((c) => (
                <button key={c || "all"} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1 text-sm font-semibold ${category === c ? "border-[var(--tenant-accent)] bg-[var(--tenant-accent)] text-[var(--tenant-on-accent)]" : "border-[var(--guest-line)]"}`}>
                  {c || "All"}
                </button>
              ))}
            </div>
          ) : null}
          {items.length === 0 ? <p>The menu is not available right now.</p> : null}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((item) => {
              const why = unavailable(item);
              const inCart = cart.find((line) => line.itemId === item.id);
              return (
                <li key={item.id} className="grid content-start gap-2 rounded border border-[var(--guest-line)] bg-[var(--guest-card)] p-3">
                  {item.photoUrl ? (
                    // A short-lived signed link to the business's own photo.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.photoUrl} alt="" className="aspect-[4/3] w-full rounded object-cover" />
                  ) : null}
                  <p className="font-semibold">{item.name}</p>
                  {item.description ? <p className="text-sm text-[var(--guest-muted)]">{item.description}</p> : null}
                  <p className="text-sm">
                    {item.pricingMode === "per_person" && item.servings ? `Serves ${item.servings} · ` : ""}{money(item.unitPriceCents)}
                    {item.dietaryTags.length ? ` · ${item.dietaryTags.map((t) => DIETARY[t] ?? t).join(", ")}` : ""}
                  </p>
                  {why ? <p className="text-sm font-semibold text-[var(--guest-warn)]">⚠ {why} for this time</p> : null}
                  {picking === item.id ? (
                    <Picker item={item} initial={inCart?.picks ?? []} onCancel={() => setPicking(null)} onDone={(picks) => add(item, picks)} />
                  ) : inCart ? (
                    <Quantity label={item.name} value={inCart.quantity} onChange={(q) => setQuantity(item.id, q)} />
                  ) : (
                    <button type="button" className={secondary} disabled={why !== null}
                      onClick={() => (item.choiceGroups.length ? setPicking(item.id) : add(item, []))}>
                      {item.choiceGroups.length ? item.choiceGroups.map((g) => `${g.name}: ${choosePrompt(g).toLowerCase()}`).join(" · ") : "Add"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <Cart
            cart={cart}
            byId={byId}
            unitOf={unitOf}
            guests={guests}
            serves={serves}
            servesKnown={servesKnown}
            food={food}
            fee={fee}
            underMinimum={underMinimum}
            minimum={zone?.minimumSubtotalCents ?? 0}
            unavailable={unavailable}
            setQuantity={setQuantity}
            edit={(itemId) => setPicking(itemId)}
          />
          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--guest-line)] bg-[var(--guest-bg)] py-3">
            <span className="tabular-nums">{cart.length} items · {money(food + fee)}{guests > 0 && food > 0 ? ` · ${money(Math.round((food + fee) / guests))} / guest` : ""}</span>
            <button type="button" className={primary} disabled={cart.length === 0 || blockedLines.length > 0 || underMinimum} onClick={() => setStep("checkout")}>Next</button>
          </div>
        </section>
      ) : null}

      {step === "checkout" || step === "pay" ? (
        <Checkout
          client={client}
          locationId={locationId}
          businessName={businessName}
          cardPayments={cardPayments}
          browsing={browsing && !whenWhereReady}
          whenWhere={whenWhere}
          ready={whenWhereReady && cart.length > 0 && blockedLines.length === 0 && !underMinimum}
          summary={summary}
          delivery={delivery}
          order={() => ({
            locationId,
            delivery,
            address: delivery ? address.trim() : null,
            postalCode: delivery ? code : null,
            deliverByAt: slot?.startsAt ?? "",
            guestCount: guests,
            lines: cart.map((line) => ({ cateringItemId: line.itemId, quantity: line.quantity, choices: line.picks })),
            menu: menu?.slug ?? null,
            contactName: null,
            contactEmail: null,
            contactPhone: null,
            dietaryNotes: null,
          })}
          food={food}
          fee={fee}
          timeZone={timeZone}
          onBack={() => setStep("menu")}
          onPaying={() => setStep("pay")}
          onFull={(next) => {
            if (next) {
              setDate(localDay(next.startsAt, timeZone));
              wanted.current = next.time;
            }
            setSlot(null);
            setReload((n) => n + 1);
            setStep("where");
          }}
          onDone={(token) => router.push(`/order/confirmed/${encodeURIComponent(token)}`)}
        />
      ) : null}
    </div>
  );
}

function WhenWhere(props: {
  deliveryOnline: boolean;
  pickupOnline: boolean;
  delivery: boolean;
  setDelivery: (d: boolean) => void;
  address: string;
  setAddress: (a: string) => void;
  zip: string;
  setZip: (z: string) => void;
  zone: StorefrontZone | null;
  code: string | null;
  today: string;
  lastDay: string | null;
  date: string;
  setDate: (d: string) => void;
  slotDay: GuestSlotDay | null;
  slotMessage: string | null;
  slot: GuestSlot | null;
  choose: (s: GuestSlot) => void;
  timeZone: string;
  guests: number;
  setGuests: (g: number) => void;
}) {
  const { delivery, zone, code, slotDay, slot, timeZone } = props;
  return (
    <div className="grid gap-5">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-lg font-semibold">Delivery or pickup</legend>
        <div className="flex gap-2" role="radiogroup">
          {props.deliveryOnline ? (
            <button type="button" role="radio" aria-checked={delivery} onClick={() => props.setDelivery(true)}
              className={`rounded-full border px-4 py-2 font-semibold ${delivery ? "border-[var(--tenant-accent)] bg-[var(--tenant-accent)] text-[var(--tenant-on-accent)]" : "border-[var(--guest-line)]"}`}>Delivery</button>
          ) : null}
          {props.pickupOnline ? (
            <button type="button" role="radio" aria-checked={!delivery} onClick={() => props.setDelivery(false)}
              className={`rounded-full border px-4 py-2 font-semibold ${!delivery ? "border-[var(--tenant-accent)] bg-[var(--tenant-accent)] text-[var(--tenant-on-accent)]" : "border-[var(--guest-line)]"}`}>Pickup</button>
          ) : null}
        </div>
      </fieldset>

      {delivery ? (
        <fieldset className="grid gap-2 sm:grid-cols-[1fr_10rem]">
          <legend className="mb-1 text-lg font-semibold">Address</legend>
          <label className="grid gap-1 text-sm">Street address<input value={props.address} onChange={(e) => props.setAddress(e.target.value)} autoComplete="street-address" className={field} /></label>
          <label className="grid gap-1 text-sm">ZIP code<input value={props.zip} onChange={(e) => props.setZip(e.target.value)} autoComplete="postal-code" inputMode="numeric" className={field} /></label>
          {code ? (
            zone ? (
              <p aria-live="polite" className="text-[var(--guest-ok)] sm:col-span-2">✓ {zone.name} zone, {money(zone.feeCents)} delivery, {money(zone.minimumSubtotalCents)} minimum</p>
            ) : (
              <p aria-live="polite" className="text-[var(--guest-warn)] sm:col-span-2">We don&apos;t deliver to that ZIP yet. Choose pickup or <Link href="/quote" className="underline">request a quote</Link>.</p>
            )
          ) : null}
        </fieldset>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[12rem_8rem]">
        <label className="grid gap-1 text-sm">Date<input type="date" min={props.today} max={props.lastDay ?? undefined} value={props.date} onChange={(e) => props.setDate(e.target.value)} className={field} /></label>
        <label className="grid gap-1 text-sm">Guests
          <input type="number" min={1} value={props.guests || ""} onChange={(e) => props.setGuests(Math.max(0, Math.round(Number(e.target.value) || 0)))} className={field} />
        </label>
      </div>

      {props.date ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-lg font-semibold">{delivery ? "Delivery time" : "Pickup time"}</legend>
          {props.slotMessage ? <p role="alert">{props.slotMessage}</p> : null}
          {slotDay?.closed ? <p role="status" className="font-semibold text-[var(--guest-warn)]">{slotDay.closed}. Pick another day.</p> : null}
          {!slotDay && !props.slotMessage ? <p className="text-sm">Finding open times…</p> : null}
          {slotDay && !slotDay.closed ? (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {slotDay.slots.map((s) => {
                const chosen = slot?.startsAt === s.startsAt;
                return (
                  <li key={s.startsAt}>
                    <button type="button" disabled={!s.open} aria-pressed={chosen} onClick={() => props.choose(s)}
                      title={s.reason ?? undefined}
                      className={`grid w-full rounded border px-2 py-2 text-center text-sm ${chosen ? "border-[var(--tenant-accent)] bg-[var(--tenant-accent)] font-semibold text-[var(--tenant-on-accent)]" : "border-[var(--guest-line)]"} disabled:cursor-not-allowed disabled:bg-[var(--guest-card)] disabled:text-[var(--guest-muted)]`}>
                      <span>{formatTime(s.startsAt, timeZone)}</span>
                      {!s.open ? <span className="text-xs">{s.reason}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {slotDay && !slotDay.closed && slotDay.slots.every((s) => !s.open) ? <p role="status">No time is open that day. Pick another day.</p> : null}
        </fieldset>
      ) : null}
    </div>
  );
}

function Quantity({ label, value, onChange }: { label: string; value: number; onChange: (q: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={secondary} aria-label={`One fewer ${label}`} onClick={() => onChange(value - 1)}>−</button>
      <input inputMode="numeric" value={value} aria-label={`How many ${label}`}
        onChange={(e) => { const q = Number(e.target.value); if (Number.isInteger(q) && q >= 0) onChange(q); }}
        className="h-11 w-16 rounded border border-[var(--guest-line)] bg-[var(--guest-field)] text-center tabular-nums" />
      <button type="button" className={secondary} aria-label={`One more ${label}`} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

/** "Choose 2": a package's groups. The item is added only when every group is within its bounds. */
function Picker({ item, initial, onDone, onCancel }: { item: StorefrontItem; initial: LinePick[]; onDone: (picks: LinePick[]) => void; onCancel: () => void }) {
  const [picks, setPicks] = useState<LinePick[]>(initial);
  const idsOf = (groupId: string) => picks.find((p) => p.groupId === groupId)?.optionIds ?? [];
  const complete = item.choiceGroups.every((g) => idsOf(g.id).length >= g.min && idsOf(g.id).length <= g.max);
  return (
    <div className="grid gap-3">
      {item.choiceGroups.map((group) => {
        const ids = idsOf(group.id);
        return (
          <fieldset key={group.id} className="grid gap-1">
            <legend className="font-semibold">{group.name}, {choosePrompt(group).toLowerCase()} <span className="font-normal">({ids.length} of {group.min || group.max})</span></legend>
            {group.options.map((option) => (
              <label key={option.id} className="flex items-center gap-2">
                <input type="checkbox" checked={ids.includes(option.id)} disabled={!ids.includes(option.id) && ids.length >= group.max}
                  onChange={(e) => {
                    const next = e.target.checked ? [...ids, option.id] : ids.filter((id) => id !== option.id);
                    setPicks([...picks.filter((p) => p.groupId !== group.id), { groupId: group.id, optionIds: next }]);
                  }} />
                {option.name}{option.priceChangeCents ? ` (${option.priceChangeCents > 0 ? "+" : "−"}${money(Math.abs(option.priceChangeCents))})` : ""}
              </label>
            ))}
          </fieldset>
        );
      })}
      <div className="flex gap-2">
        <button type="button" className={primary} disabled={!complete} onClick={() => onDone(picks)}>Add</button>
        <button type="button" className={secondary} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function Cart(props: {
  cart: CartLine[];
  byId: Map<string, StorefrontItem>;
  unitOf: (line: CartLine) => number;
  guests: number;
  serves: number;
  servesKnown: boolean;
  food: number;
  fee: number;
  underMinimum: boolean;
  minimum: number;
  unavailable: (item: StorefrontItem) => string | null;
  setQuantity: (itemId: string, q: number) => void;
  edit: (itemId: string) => void;
}) {
  const { cart, byId, guests, serves } = props;
  if (cart.length === 0) return <p className="text-sm text-[var(--guest-muted)]">Your cart is empty. Add something from the menu.</p>;
  return (
    <section className="grid gap-2 rounded border border-[var(--guest-line)] p-3" aria-label="Cart">
      <h2 className="text-lg font-semibold">Cart</h2>
      <ul className="grid gap-2">
        {cart.map((line) => {
          const item = byId.get(line.itemId);
          if (!item) return null;
          const why = props.unavailable(item);
          return (
            <li key={line.itemId} className="grid gap-1 border-b border-[var(--guest-line)] pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{line.quantity} × {item.name}</span>
                <span className="tabular-nums">{money(line.quantity * props.unitOf(line))}</span>
              </div>
              {choicesFor(item.choiceGroups, line.picks).map((c) => <span key={c.groupId} className="text-sm">{choiceText(c)}</span>)}
              {why ? <span className="text-sm font-semibold text-[var(--guest-warn)]">⚠ {why} for this time. Remove it or pick a later time.</span> : null}
              <div className="flex flex-wrap items-center gap-3">
                <Quantity label={item.name} value={line.quantity} onChange={(q) => props.setQuantity(item.id, q)} />
                {item.choiceGroups.length ? <button type="button" className="text-sm font-semibold underline" onClick={() => props.edit(item.id)}>Change choices</button> : null}
                <button type="button" className="text-sm font-semibold underline" onClick={() => props.setQuantity(item.id, 0)}>Remove</button>
              </div>
            </li>
          );
        })}
      </ul>
      {props.servesKnown && guests > 0 ? (
        serves >= guests
          ? <p className="font-semibold text-[var(--guest-ok)]">Serves {serves} of {guests} ✓</p>
          : <p className="font-semibold text-[var(--guest-warn)]">⚠ Serves {serves} of {guests}</p>
      ) : null}
      <dl className="grid gap-1 text-right tabular-nums">
        <div className="flex justify-end gap-4"><dt>Food</dt><dd>{money(props.food)}</dd></div>
        {props.fee ? <div className="flex justify-end gap-4"><dt>Delivery</dt><dd>{money(props.fee)}</dd></div> : null}
        <div className="flex justify-end gap-4 font-semibold"><dt>Before tax</dt><dd>{money(props.food + props.fee)}</dd></div>
        {guests > 0 ? <div className="flex justify-end gap-4 text-sm"><dt>Per guest</dt><dd>{money(Math.round((props.food + props.fee) / guests))} / guest</dd></div> : null}
      </dl>
      {props.underMinimum ? <p className="text-[var(--guest-warn)]">⚠ Delivery here needs at least {money(props.minimum)} of food.</p> : null}
    </section>
  );
}

function Checkout(props: {
  client: StorefrontClient | null;
  locationId: string;
  businessName: string;
  cardPayments: boolean;
  browsing: boolean;
  whenWhere: React.ReactNode;
  ready: boolean;
  summary: string;
  delivery: boolean;
  order: () => import("@/lib/catering-public").GuestOrderWrite;
  food: number;
  fee: number;
  timeZone: string;
  onBack: () => void;
  onPaying: () => void;
  onFull: (next: GuestSlot | null) => void;
  onDone: (token: string) => void;
}) {
  const client = props.client;
  const [name, setName] = useState(client?.name ?? "");
  const [email, setEmail] = useState(client?.email ?? "");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [company, setCompany] = useState(client?.company ?? "");
  const [po, setPo] = useState("");
  const [costCenter, setCostCenter] = useState("");
  const [taxExempt, setTaxExempt] = useState(false);
  const [dietary, setDietary] = useState("");
  const [driver, setDriver] = useState("");
  const [payment, setPayment] = useState<"card" | "invoice">(client?.payLater ? "invoice" : props.cardPayments ? "card" : "invoice");
  const [houseEmail, setHouseEmail] = useState("");
  const [houseCode, setHouseCode] = useState("");
  const [house, setHouse] = useState<{ token: string; name: string } | null>(null);
  // A client on a house account pays on invoice as their account; anyone else proves a house account with an emailed code.
  const invoiceReady = payment === "invoice" && (client?.payLater === true || house !== null);
  const [houseMessage, setHouseMessage] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; quote?: boolean } | null>(null);
  const [placed, setPlaced] = useState<CheckoutAnswer | null>(null);
  const [full, setFull] = useState<CheckoutAnswer | null>(null);
  const [pending, start] = useTransition();

  const settle = (result: CheckoutResult) => {
    if (result.kind === "refused") return setMessage({ text: result.message, quote: result.quoteLink });
    if (result.kind === "full") {
      setPlaced(null);
      return setFull(result.answer);
    }
    const answer = result.answer;
    if (answer.outcome === "held" && answer.payment) {
      setPlaced(answer);
      props.onPaying();
      return;
    }
    if (answer.token) props.onDone(answer.token);
    else setMessage({ text: answer.nextStep });
  };

  const place = () =>
    start(async () => {
      setMessage(null);
      setFull(null);
      const base = props.order();
      settle(await placeCheckout({
        order: { ...base, contactName: name.trim() || null, contactEmail: email.trim() || null, contactPhone: phone.trim() || null, dietaryNotes: dietary.trim() || null },
        company: company.trim() || null,
        poNumber: po.trim() || null,
        costCenter: costCenter.trim() || null,
        taxExemptRequested: taxExempt,
        driverNote: props.delivery ? driver.trim() || null : null,
        payment,
        houseToken: payment === "invoice" && !client ? house?.token ?? null : null,
      }));
    });

  if (full) {
    return (
      <section className="grid gap-3" aria-label="Checkout">
        <p role="alert" className="font-semibold text-[var(--guest-warn)]">{full.refunded ? full.nextStep : "That time just filled up. Nothing was charged."}</p>
        {full.nextOpen ? (
          <p>The next open time is {formatDay(localDay(full.nextOpen.startsAt, props.timeZone))} {formatTime(full.nextOpen.startsAt, props.timeZone)}.</p>
        ) : <p>Pick another day.</p>}
        <button type="button" className={primary} onClick={() => props.onFull(full.nextOpen)}>{full.nextOpen ? "Use the next open time" : "Pick another time"}</button>
      </section>
    );
  }

  if (placed?.payment && placed.orderId && placed.token) {
    return (
      <section className="grid gap-3" aria-label="Payment">
        <p className="font-semibold">Order {placed.number} · Total {money(placed.totalCents)}</p>
        <p>Pay {money(placed.dueNowCents)} now{placed.dueNowCents < placed.totalCents ? " as your deposit" : ""}.
          {placed.holdExpiresAt ? ` We're holding your time until ${formatTime(placed.holdExpiresAt, props.timeZone)}.` : ""}</p>
        <GuestCard
          checkout={placed.payment}
          amountCents={placed.dueNowCents}
          capture={(sessionId) => finishPayment(placed.orderId!, sessionId, placed.token!)}
          onResult={settle}
        />
        {message ? <p role="alert">{message.text}</p> : null}
      </section>
    );
  }

  return (
    <section className="grid gap-5" aria-label="Checkout">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--guest-line)] bg-[var(--guest-card)] px-3 py-2">
        <span className="font-semibold">{props.summary}</span>
        <button type="button" className="font-semibold underline" onClick={props.onBack}>Back to the menu</button>
      </div>
      {props.browsing ? <div className="grid gap-2"><h2 className="text-lg font-semibold">When and where</h2>{props.whenWhere}</div> : null}

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-1 text-lg font-semibold">Contact</legend>
        <label className="grid gap-1 text-sm">Name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required className={field} /></label>
        <label className="grid gap-1 text-sm">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={field} /></label>
        <label className="grid gap-1 text-sm">Phone<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" className={field} /></label>
        <label className="grid gap-1 text-sm">Company<input value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" className={field} /></label>
        <label className="grid gap-1 text-sm">PO<input value={po} maxLength={60} onChange={(e) => setPo(e.target.value)} className={field} /></label>
        <label className="grid gap-1 text-sm">Cost center<input value={costCenter} maxLength={60} onChange={(e) => setCostCenter(e.target.value)} className={field} /></label>
      </fieldset>
      <label className="flex items-center gap-2"><input type="checkbox" checked={taxExempt} onChange={(e) => setTaxExempt(e.target.checked)} /> We are tax-exempt; we&apos;ll send the certificate.</label>
      <label className="grid gap-1 text-sm">Dietary needs<textarea value={dietary} maxLength={500} onChange={(e) => setDietary(e.target.value)} className={`${field} h-20 py-2`} placeholder="2 vegan, 1 nut allergy" /></label>
      {props.delivery ? (
        <label className="grid gap-1 text-sm">Notes for the driver<textarea value={driver} maxLength={500} onChange={(e) => setDriver(e.target.value)} className={`${field} h-20 py-2`} placeholder="Loading dock on 2nd Ave; ask for Maria" /></label>
      ) : null}

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-lg font-semibold">Pay</legend>
        <div className="flex flex-wrap gap-4">
          {props.cardPayments ? <label className="flex items-center gap-2"><input type="radio" checked={payment === "card"} onChange={() => setPayment("card")} /> Card</label> : null}
          {client && !client.payLater ? null : (
            <label className="flex items-center gap-2">
              <input type="radio" checked={payment === "invoice"} onChange={() => setPayment("invoice")} />
              {client ? ` Invoice to ${client.company ?? "your account"}` : " Invoice (house accounts)"}
            </label>
          )}
        </div>
        {client ? (
          client.payLater && payment === "invoice" ? <p className="text-[var(--guest-ok)]">✓ We&apos;ll invoice {client.company ?? "your account"}.</p> : null
        ) : payment === "invoice" ? (
          house ? (
            <p className="text-[var(--guest-ok)]">✓ Paying on invoice as {house.name}.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_8rem_auto] sm:items-end">
              <label className="grid gap-1 text-sm">Your account&apos;s email<input type="email" value={houseEmail} onChange={(e) => setHouseEmail(e.target.value)} className={field} /></label>
              <button type="button" className={secondary} disabled={pending || !houseEmail.includes("@")}
                onClick={() => start(async () => setHouseMessage((await sendHouseCode(houseEmail)).message))}>Email me a code</button>
              <label className="grid gap-1 text-sm">Code<input inputMode="numeric" maxLength={6} value={houseCode} onChange={(e) => setHouseCode(e.target.value)} className={field} /></label>
              <button type="button" className={secondary} disabled={pending || houseCode.trim().length !== 6}
                onClick={() => start(async () => {
                  const checked = await checkHouseCode(houseEmail, houseCode);
                  if (checked.ok) { setHouse({ token: checked.token, name: checked.name }); setHouseMessage(null); }
                  else setHouseMessage(checked.message);
                })}>Use code</button>
              {houseMessage ? <p role="status" className="text-sm sm:col-span-4">{houseMessage}</p> : null}
            </div>
          )
        ) : null}
        {!props.cardPayments && payment === "invoice" && !invoiceReady ? <p className="text-sm">Not a house account? Call us to order.</p> : null}
      </fieldset>

      <div className="grid gap-1 text-right tabular-nums">
        <p>Food {money(props.food)}{props.fee ? ` · Delivery ${money(props.fee)}` : ""}</p>
        <p className="text-sm text-[var(--guest-muted)]">Tax and any service charge are added when you place the order.</p>
      </div>
      {message ? (
        <p role="alert" className="font-semibold text-[var(--guest-bad)]">
          {message.text} {message.quote ? <Link href="/quote" className="underline">Request a quote</Link> : null}
        </p>
      ) : null}
      <button type="button" className={`${primary} w-fit`} onClick={place}
        disabled={pending || !props.ready || !name.trim() || (!email.trim() && !phone.trim()) || (payment === "invoice" && !invoiceReady)}>
        {pending ? "Placing your order…" : "Place order"}
      </button>
      {!props.ready ? <p className="text-sm">Choose when and where, and a cart that fits that time, to place the order.</p> : null}
    </section>
  );
}
