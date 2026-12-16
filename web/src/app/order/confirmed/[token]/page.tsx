import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { guestOrder, publicBusiness } from "@/lib/catering-public";
import { choiceText } from "@/lib/choices";
import { formatDay, formatTime, localDay } from "@/lib/local-time";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** The guest's own page for an order (Sprint 5.6): what happens next, the summary, add to calendar, and "Order again". */
export default function ConfirmedPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<PortalShell brand={null}><p>Loading your order…</p></PortalShell>}>
      <Confirmed params={params} />
    </Suspense>
  );
}

async function Confirmed({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [business, order] = await Promise.all([publicBusiness(), guestOrder(token)]);
  if (!business.ok || (!order.ok && order.status === 404)) notFound();
  const brand = business.value.brand;
  if (!order.ok) return <PortalShell brand={brand}><p role="alert">Your order could not be shown right now. Please try again in a moment.</p></PortalShell>;
  const o = order.value;
  const zone = o.timeZone ?? "UTC";
  const tone = o.status === "cancelled" ? "text-[var(--guest-bad)]" : o.status === "confirmed" ? "text-[var(--guest-ok)]" : "text-[var(--guest-warn)]";
  return (
    <PortalShell brand={brand}>
      <article className="grid gap-5">
        <header className="grid gap-1">
          <p className="text-sm text-[var(--guest-muted)]">Order {o.number}</p>
          <h1 className={`text-2xl font-semibold ${tone}`}>{o.nextStep}</h1>
          <p>
            {o.delivery ? "Delivery" : "Pickup"} · {formatDay(localDay(o.deliverByAt, zone))} · {formatTime(o.deliverByAt, zone)} · {o.guestCount} guests
          </p>
          <p className="text-sm">{o.venue}{o.poNumber ? ` · PO ${o.poNumber}` : ""}</p>
        </header>
        <ul className="grid gap-2">
          {o.lines.map((line, i) => (
            <li key={`${line.cateringItemId}-${i}`} className="flex flex-wrap justify-between gap-2 border-b border-[var(--guest-line)] pb-2">
              <span>
                {line.quantity} × {line.name}
                {line.choices.map((c) => <span key={c.groupId} className="block text-sm text-[var(--guest-muted)]">{choiceText(c)}</span>)}
              </span>
              <span className="tabular-nums">{money(line.quantity * line.unitPriceCents)}</span>
            </li>
          ))}
        </ul>
        <p className="text-right text-lg font-semibold tabular-nums">Total {money(o.totalCents)}</p>
        <div className="flex flex-wrap gap-3">
          {o.status !== "cancelled" ? (
            <a href={`/order/confirmed/${encodeURIComponent(token)}/calendar`}
              className="inline-flex h-11 items-center rounded border border-[var(--guest-line)] px-4 font-semibold no-underline">Add to calendar</a>
          ) : null}
          <Link href={`/order?again=${encodeURIComponent(token)}`}
            className="inline-flex h-11 items-center rounded bg-[var(--tenant-accent)] px-5 font-semibold text-[var(--tenant-on-accent)] no-underline hover:bg-[var(--tenant-accent-hover)]">
            Order again
          </Link>
        </div>
      </article>
    </PortalShell>
  );
}
