import Link from "next/link";
import { ClockStrip } from "@/app/staff/clock-strip";
import { addPartAction, setPartSubtotals } from "@/app/staff/jobs/[id]/job-actions";
import { when } from "@/app/staff/staff-format";
import { dollars } from "@/lib/catering-api";
import type { CateringBookingMoney, CateringJob } from "@/lib/catering-jobs";
import type { ClockRules } from "@/lib/clock-rules";

const field = "h-10 rounded border border-black/10 px-2 dark:border-white/15";

/** A part's label: its name, or "This job" before it has one. */
export const partLabel = (name: string | null | undefined) => name ?? "This job";

/**
 * The parts strip (Sprint 3.5): "Breakfast 7:30 · Lunch 11:30 · + Add part", shown only when the booking has two or more parts. The
 * selected part fills the tabs.
 */
export function PartsStrip({ job, zone, tab }: { job: CateringJob; zone: string; tab: string }) {
  const parts = job.parts ?? [];
  if (parts.length < 2) return null;
  return (
    <nav className="flex flex-wrap items-center gap-2 text-sm" aria-label="Parts of this booking">
      {parts.map((part) => (
        <Link
          key={part.id}
          href={`/jobs/${part.id}?tab=${tab}`}
          aria-current={part.id === job.id ? "page" : undefined}
          className={`rounded border px-3 py-1 no-underline ${part.id === job.id ? "border-[#0B162A] bg-[#0B162A] text-white" : "border-black/15 text-[#0B162A]"} ${part.status === "cancelled" ? "line-through" : ""}`}
        >
          {partLabel(part.partName)} {when(part.deliverByAt, zone)}
        </Link>
      ))}
      <Link href={`/jobs/${job.id}?tab=${tab}&addPart=1`} className="font-semibold text-[#0B162A]">+ Add part</Link>
    </nav>
  );
}

/** "Add a part": its name (and this part's, when it has none) and its own clocks; staff type deliver-by and the others follow. */
export function AddPartForm({ job, rules, zone }: { job: CateringJob; rules: ClockRules; zone: string }) {
  return (
    <form action={addPartAction} className="grid gap-3 rounded border border-black/15 p-4">
      <input type="hidden" name="id" value={job.id} />
      <p className="font-semibold">Add a part to this booking</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {job.partName ? null : (
          <label className="grid gap-1 text-sm">
            Name this part
            <input name="currentPartName" maxLength={60} placeholder="Breakfast" className={field} />
          </label>
        )}
        <label className="grid gap-1 text-sm">
          New part
          <input name="partName" required maxLength={60} placeholder="Lunch" className={field} />
        </label>
      </div>
      <ClockStrip
        rules={rules}
        initialStyle={job.serviceStyle}
        initialZoneId={job.deliveryZoneId}
        initial={{ kitchenReadyAt: "", driverPickupAt: "", deliverByAt: "", serveEndAt: "" }}
      />
      <input type="hidden" name="serviceStyle" value={job.serviceStyle} />
      <input type="hidden" name="deliveryZoneId" value={job.deliveryZoneId ?? ""} />
      <p className="text-xs">
        It starts from this part&apos;s service, guests, venue and notes, in {zone} time, with no menu yet. It keeps its own clocks, lines and revision.
      </p>
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary">Add part</button>
        <Link href={`/jobs/${job.id}`} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Cancel</Link>
      </div>
    </form>
  );
}

/** Money › Whole booking (Sprint 3.5): each part's total, payments across the booking, and the client's part subtotals setting. */
export function BookingMoney({ job, money }: { job: CateringJob; money: CateringBookingMoney }) {
  return (
    <div className="grid gap-3">
      <ul className="border-t border-black/10 text-sm">
        {money.parts.map((part) => (
          <li key={part.id} className="flex justify-between gap-4 border-b border-black/10 py-2">
            <span>{partLabel(part.partName)}{part.status === "cancelled" ? " (cancelled)" : ""}</span>
            <span className="tabular-nums">${dollars(part.totalCents)}</span>
          </li>
        ))}
        <li className="flex justify-between gap-4 border-b border-black/10 py-2 font-semibold"><span>Booking total</span><span className="tabular-nums">${dollars(money.totalCents)}</span></li>
        <li className="flex justify-between gap-4 border-b border-black/10 py-2"><span>Paid across the booking</span><span className="tabular-nums">${dollars(money.appliedCents)}</span></li>
        <li className={`flex justify-between gap-4 py-2 font-semibold ${money.balanceCents > 0 ? "text-[#8a2702]" : ""}`}><span>Booking balance</span><span className="tabular-nums">${dollars(money.balanceCents)}</span></li>
      </ul>
      <form action={setPartSubtotals} className="flex flex-wrap items-center gap-3 text-sm">
        <input type="hidden" name="id" value={job.id} />
        <input type="hidden" name="bookingId" value={money.bookingId} />
        <label className="flex items-center gap-2">
          <input type="checkbox" name="showPartSubtotals" defaultChecked={money.showPartSubtotals} />
          The client also sees a subtotal per part
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Save</button>
      </form>
      <p className="text-xs">The proposal and invoice always show the booking total. A part completes when the booking owes nothing.</p>
    </div>
  );
}
