/** What the meter needs: guests and jobs due, and the caps (null: no cap). */
export interface CapacityFigures {
  guests: number;
  guestCap: number | null;
  jobs: number;
  jobCap: number | null;
  /** Sprint 5.9: the storefront's slots that day: a blocked day's words, and each slot's start and whether it is full. */
  slots?: { closed: string | null; slotMinutes: number; slots: { time: string; full: boolean }[] } | null;
  /** Sprint 8.3: the day's block, even one that leaves online ordering open; staff are warned either way. */
  blockedReason?: string | null;
}

/** "11:30" → "11:30 am". */
function clock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/**
 * Sprint 5.9: a phone order on a blocked day, or in a slot the storefront counts as full, warns in the same words GeekAPI keeps with the
 * override reason. localTime is "HH:mm" in the location's time.
 */
export function slotWarnings(day: CapacityFigures, localTime: string): string[] {
  if (day.blockedReason) return [`A blocked day (Closed: ${day.blockedReason}).`];
  if (!day.slots) return [];
  if (day.slots.closed) return [`A blocked day (${day.slots.closed}).`];
  const [h, m] = localTime.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return [];
  const minutes = h * 60 + m;
  const slot = [...day.slots.slots].reverse().find((s) => {
    const [sh, sm] = s.time.split(":").map(Number);
    const start = sh * 60 + sm;
    return start <= minutes && minutes < start + day.slots!.slotMinutes;
  });
  return slot?.full ? [`The ${clock(slot.time)} slot is full.`] : [];
}

/** The fullest of the two against its cap, from 0; null when neither has a cap. */
export function capacityLoad(day: CapacityFigures): number | null {
  const loads = [day.guestCap ? day.guests / day.guestCap : null, day.jobCap ? day.jobs / day.jobCap : null].filter((n): n is number => n !== null);
  return loads.length ? Math.max(...loads) : null;
}

/**
 * The capacity meter (Reference: Shared components): guests and jobs against the location's daily caps. Amber from 80%, red at
 * 100% with the words "Over the daily cap", so the state never rests on color alone.
 */
export function CapacityMeter({ label, day }: { label: string; day: CapacityFigures }) {
  const load = capacityLoad(day);
  const over = load !== null && load >= 1;
  const near = load !== null && !over && load >= 0.8;
  const tone = over ? "border-[#C83803] bg-[#C83803]/10 text-[#8a2702]" : near ? "border-amber-500 bg-amber-100 text-amber-900" : "border-black/10";
  const of = (count: number, cap: number | null) => (cap ? `${count} / ${cap}` : `${count}, no cap`);
  return (
    <div className={`rounded border px-3 py-2 text-sm ${tone}`} role="status">
      <p>
        <span className="font-semibold">Capacity {label}:</span> guests {of(day.guests, day.guestCap)} · jobs {of(day.jobs, day.jobCap)}
      </p>
      {over ? <p className="font-semibold">Over the daily cap</p> : near ? <p className="font-semibold">Near the daily cap</p> : null}
      {load !== null ? (
        <div className="mt-1 h-1.5 w-full rounded bg-black/10" aria-hidden>
          <div className={`h-1.5 rounded ${over ? "bg-[#C83803]" : near ? "bg-amber-500" : "bg-[#0B162A]"}`} style={{ width: `${Math.min(load, 1) * 100}%` }} />
        </div>
      ) : null}
    </div>
  );
}
