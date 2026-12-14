"use client";

import { useState } from "react";
import { saveOrdering } from "@/app/staff/settings/actions";
import type { BlockedDay, OrderingCutoff, OrderingSettings, Weekday } from "@/lib/catering-api";

const WEEKDAYS: readonly Weekday[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const field = "h-10 rounded border border-black/10 px-2";

/** "10:00:00" → "10:00" for a time input; "10:00" → "10:00:00" for GeekAPI. */
const hm = (value: string | null | undefined) => (value ? value.slice(0, 5) : "");
const hms = (value: string) => (value ? `${value}:00` : null);

const DEFAULTS = { slotMinutes: 30, opensAt: "10:00", closesAt: "19:00", leadHours: 24, onlineStyles: ["pickup", "drop_off"] };

/**
 * Settings › Ordering (Sprint 5.1), per location: slot length and hours, delivery hours, notice, capacity per slot as orders or dollars,
 * cut-offs ("orders for Monday close Friday 2:00 pm"), the auto-accept limit, which services guests can order online, and blocked days
 * with their reasons. A service that is off sends the guest to the quote page.
 */
export function OrderingSettingsForm({ locationId, version, settings, styles }: {
  locationId: string;
  version: number;
  settings: OrderingSettings | null;
  styles: readonly (readonly [string, string])[];
}) {
  const [slotMinutes, setSlotMinutes] = useState(settings?.slotMinutes ?? DEFAULTS.slotMinutes);
  const [opensAt, setOpensAt] = useState(hm(settings?.opensAt) || DEFAULTS.opensAt);
  const [closesAt, setClosesAt] = useState(hm(settings?.closesAt) || DEFAULTS.closesAt);
  const [deliveryFrom, setDeliveryFrom] = useState(hm(settings?.deliveryFrom));
  const [deliveryUntil, setDeliveryUntil] = useState(hm(settings?.deliveryUntil));
  const [leadHours, setLeadHours] = useState(settings?.leadHours ?? DEFAULTS.leadHours);
  const [capacityKind, setCapacityKind] = useState<"" | "orders" | "dollars">(settings?.capacityKind ?? "");
  const [capacity, setCapacity] = useState(
    settings?.capacityPerSlot == null ? "" : String(settings.capacityKind === "dollars" ? settings.capacityPerSlot / 100 : settings.capacityPerSlot));
  const [autoAccept, setAutoAccept] = useState(settings?.autoAcceptLimitCents == null ? "" : String(settings.autoAcceptLimitCents / 100));
  const [online, setOnline] = useState<string[]>(settings?.onlineStyles ?? DEFAULTS.onlineStyles);
  const [cutoffs, setCutoffs] = useState<OrderingCutoff[]>(settings?.cutoffs ?? []);
  const [blocked, setBlocked] = useState<BlockedDay[]>(settings?.blockedDays ?? []);

  const amount = Number(capacity);
  const limit = Number(autoAccept);
  const payload: OrderingSettings = {
    slotMinutes,
    opensAt: hms(opensAt),
    closesAt: hms(closesAt),
    deliveryFrom: deliveryFrom && deliveryUntil ? hms(deliveryFrom) : null,
    deliveryUntil: deliveryFrom && deliveryUntil ? hms(deliveryUntil) : null,
    leadHours,
    capacityKind: capacityKind && capacity !== "" ? capacityKind : null,
    capacityPerSlot: capacityKind && capacity !== "" && Number.isFinite(amount)
      ? Math.round(capacityKind === "dollars" ? amount * 100 : amount) : null,
    cutoffs,
    autoAcceptLimitCents: autoAccept !== "" && Number.isFinite(limit) ? Math.round(limit * 100) : null,
    onlineStyles: online,
    blockedDays: blocked,
  };

  return (
    <form action={saveOrdering} className="grid gap-4 text-sm">
      <input type="hidden" name="id" value={locationId} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="settings" value={JSON.stringify(payload)} />

      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-1 font-semibold">Slots</legend>
        <label className="grid gap-1">
          Slot length
          <select value={slotMinutes} onChange={(e) => setSlotMinutes(Number(e.target.value))} className={field}>
            {[15, 30, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}
          </select>
        </label>
        <label className="grid gap-1">
          First slot
          <input type="time" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} className={field} required />
        </label>
        <label className="grid gap-1">
          Last slot
          <input type="time" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} className={field} required />
        </label>
      </fieldset>

      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-1 font-semibold">Delivery hours</legend>
        <label className="grid gap-1">
          From
          <input type="time" value={deliveryFrom} onChange={(e) => setDeliveryFrom(e.target.value)} className={field} />
        </label>
        <label className="grid gap-1">
          Until
          <input type="time" value={deliveryUntil} onChange={(e) => setDeliveryUntil(e.target.value)} className={field} />
        </label>
        <p className="self-end">Leave both empty and deliveries use the slot hours.</p>
      </fieldset>

      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-1 font-semibold">Notice and capacity</legend>
        <label className="grid gap-1">
          Notice, hours
          <input type="number" min={0} max={1440} value={leadHours}
            onChange={(e) => setLeadHours(Math.max(0, Math.round(Number(e.target.value) || 0)))} className={field} />
        </label>
        <label className="grid gap-1">
          Capacity per slot
          <select value={capacityKind} onChange={(e) => setCapacityKind(e.target.value as "" | "orders" | "dollars")} className={field}>
            <option value="">No cap</option>
            <option value="orders">Orders</option>
            <option value="dollars">Dollars of food</option>
          </select>
        </label>
        {capacityKind ? (
          <label className="grid gap-1">
            {capacityKind === "orders" ? "Orders per slot" : "Dollars per slot"}
            <input type="number" min={1} step={capacityKind === "dollars" ? "0.01" : "1"} value={capacity}
              onChange={(e) => setCapacity(e.target.value)} className={field} required />
          </label>
        ) : null}
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-1 font-semibold">Online services</legend>
        <div className="flex flex-wrap gap-4">
          {styles.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input type="checkbox" checked={online.includes(value)}
                onChange={(e) => setOnline(e.target.checked ? [...online, value] : online.filter((s) => s !== value))} />
              {label}
            </label>
          ))}
        </div>
        <p>A guest who wants a service that is off is sent to the quote page.</p>
      </fieldset>

      <label className="grid gap-1 sm:w-64">
        Auto-accept orders up to, $
        <input type="number" min={0} step="0.01" value={autoAccept} placeholder="Every order" onChange={(e) => setAutoAccept(e.target.value)} className={field} />
        <span>Larger orders wait on Today for Accept or Decline. Empty accepts every order.</span>
      </label>

      <fieldset className="grid gap-2">
        <legend className="mb-1 font-semibold">Cut-offs</legend>
        {cutoffs.length === 0 ? <p>No cut-off: the notice alone decides.</p> : null}
        {cutoffs.map((cutoff, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1">
              Orders for
              <select value={cutoff.forDay} onChange={(e) => setCutoffs(cutoffs.map((c, j) => (j === i ? { ...c, forDay: e.target.value as OrderingCutoff["forDay"] } : c)))} className={field}>
                {WEEKDAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="grid gap-1">
              close
              <select value={cutoff.closesDay} onChange={(e) => setCutoffs(cutoffs.map((c, j) => (j === i ? { ...c, closesDay: e.target.value as OrderingCutoff["closesDay"] } : c)))} className={field}>
                {WEEKDAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="grid gap-1">
              at
              <input type="time" value={hm(cutoff.closesAt)} required
                onChange={(e) => setCutoffs(cutoffs.map((c, j) => (j === i ? { ...c, closesAt: hms(e.target.value) ?? c.closesAt } : c)))} className={field} />
            </label>
            <button type="button" onClick={() => setCutoffs(cutoffs.filter((_, j) => j !== i))} className="h-10 font-semibold">Remove</button>
          </div>
        ))}
        <button type="button" className="w-fit font-semibold"
          onClick={() => setCutoffs([...cutoffs, { forDay: "Monday", closesDay: "Friday", closesAt: "14:00:00" }])}>
          + Add cut-off
        </button>
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-1 font-semibold">Blocked days</legend>
        {blocked.length === 0 ? <p>No blocked day.</p> : null}
        {blocked.map((day, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1">
              Date
              <input type="date" value={day.date} required onChange={(e) => setBlocked(blocked.map((b, j) => (j === i ? { ...b, date: e.target.value } : b)))} className={field} />
            </label>
            <label className="grid gap-1">
              Reason guests see
              <input value={day.reason} required maxLength={80} placeholder="holiday"
                onChange={(e) => setBlocked(blocked.map((b, j) => (j === i ? { ...b, reason: e.target.value } : b)))} className={field} />
            </label>
            <label className="flex h-10 items-center gap-2">
              <input type="checkbox" checked={day.closeOnline !== false}
                onChange={(e) => setBlocked(blocked.map((b, j) => (j === i ? { ...b, closeOnline: e.target.checked } : b)))} />
              Also close online ordering
            </label>
            <button type="button" onClick={() => setBlocked(blocked.filter((_, j) => j !== i))} className="h-10 font-semibold">Remove</button>
          </div>
        ))}
        <button type="button" className="w-fit font-semibold" onClick={() => setBlocked([...blocked, { date: "", reason: "", closeOnline: true }])}>+ Block a day</button>
      </fieldset>

      <button type="submit" className="btn btn-primary w-fit">Save ordering</button>
    </form>
  );
}
