/** What the meter needs: guests and jobs due, and the caps (null: no cap). */
export interface CapacityFigures {
  guests: number;
  guestCap: number | null;
  jobs: number;
  jobCap: number | null;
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
