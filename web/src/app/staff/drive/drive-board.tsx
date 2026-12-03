import Link from "next/link";
import { cookies } from "next/headers";
import { recordDelivery, voidDelivery } from "@/app/staff/drive/actions";
import { driverDay } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

function utcDay(raw: string | undefined): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : new Date().toISOString().slice(0, 10);
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

function clock(iso: string): string {
  const match = iso.match(/T(\d{2}:\d{2})/);
  return match ? `${match[1]} UTC` : iso;
}

export async function DriveBoard({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const date = utcDay(typeof params.date === "string" ? params.date : undefined);
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const day = await driverDay(session.accessToken, date);
  if (!day.ok) return <p role="alert">GeekAPI refused the route ({day.status}): {day.detail}</p>;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/drive?date=${shift(date, -1)}`} className="underline">Previous day</Link>
        <span>{date} UTC</span>
        <Link href={`/drive?date=${shift(date, 1)}`} className="underline">Next day</Link>
      </div>
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {day.value.length === 0 ? <p>No deliveries on this day.</p> : null}
      <ol className="flex flex-col gap-4">
        {day.value.map((stop, index) => (
          <li key={stop.id} className="rounded border border-black/10 p-4 dark:border-white/15">
            <p className="text-sm text-zinc-500">Stop {index + 1}</p>
            <p className="text-2xl font-semibold">{clock(stop.driverPickupAt)}</p>
            <p className="mt-1 text-lg">{stop.venue}</p>
            <p className="text-sm text-zinc-500">
              Deliver {clock(stop.deliverByAt)} · {stop.guestCount} guests · {stop.serviceStyle} · {stop.status}
            </p>
            {stop.dietaryNotes ? <p className="mt-2 text-sm">{stop.dietaryNotes}</p> : null}
            <ul className="mt-3 flex flex-col gap-1">
              {stop.lines.map((line) => (
                <li key={line.id}>{line.quantity} × {line.name}</li>
              ))}
            </ul>
            {stop.proof ? (
              <form action={voidDelivery} className="mt-4 grid gap-2">
                <p className="text-sm">Received by {stop.proof.receivedBy} at {clock(stop.proof.deliveredAt)}.{stop.proof.note ? ` ${stop.proof.note}` : ""}</p>
                <input type="hidden" name="date" value={date} />
                <input type="hidden" name="id" value={stop.proof.id} />
                <label className="grid gap-1 text-sm">
                  Void reason
                  <input name="reason" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <button type="submit" className="h-10 rounded border border-black/15 px-3 text-sm dark:border-white/20">Void proof</button>
              </form>
            ) : stop.status === "out_for_delivery" ? (
              <form action={recordDelivery} className="mt-4 grid gap-2">
                <input type="hidden" name="date" value={date} />
                <input type="hidden" name="id" value={stop.id} />
                <label className="grid gap-1 text-sm">
                  Received by
                  <input name="receivedBy" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <label className="grid gap-1 text-sm">
                  Note
                  <input name="note" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <button type="submit" className="h-12 rounded bg-black px-4 text-base text-white dark:bg-white dark:text-black">Record delivery</button>
              </form>
            ) : (
              <p className="mt-4 text-sm text-zinc-500">Proof waits until this job is out for delivery.</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
