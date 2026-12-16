import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { PortalShell } from "@/components/portal/portal-shell";
import { getPublicPortal, listClientOrders } from "@/lib/catering-portal";
import { dollars } from "@/lib/catering-api";
import { viewMode } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

async function MyOrdersContent() {
  const session = await readSession(await cookies());
  const isDemo = (await viewMode()) === "demo";
  const portal = await getPublicPortal(session?.accessToken ?? null);
  const settings = portal.ok ? portal.value.settings : null;
  const pages = portal.ok ? portal.value.pages : [];

  if (!session) {
    return (
      <PortalShell settings={settings} pages={pages} account={false} isDemo={isDemo}>
        <section className="mx-auto max-w-lg rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-8 text-center">
          <h1 className="font-[var(--font-sora)] text-2xl font-extrabold text-[var(--portal-fg)]">Sign in to view your orders</h1>
          <p className="mt-2 text-sm text-[var(--portal-muted)]">
            Review past company orders, check balances, and reorder catering trays in one click.
          </p>
          <a href="/api/auth/login?next=/my-orders" className="btn btn-primary mt-5 inline-flex no-underline">
            Client Sign In
          </a>
        </section>
      </PortalShell>
    );
  }

  const orders = await listClientOrders(session.accessToken);

  return (
    <PortalShell settings={settings} pages={pages} account isDemo={isDemo}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-sora)] text-3xl font-extrabold text-[var(--portal-fg)]">My Company Orders</h1>
          <p className="mt-1 text-sm text-[var(--portal-muted)]">
            Upcoming deliveries, past events, and balances for your organization.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/order" className="btn btn-primary no-underline">New Order</Link>
          <Link href="/quote" className="btn border border-[var(--portal-line)] text-[var(--portal-fg)] no-underline hover:bg-white/10">
            Request Quote
          </Link>
        </div>
      </div>

      {!orders.ok ? (
        <p role="alert" className="mt-6 rounded border border-[#C83803] bg-[#C83803]/20 p-4 text-sm">
          We could not load your order history right now. Contact the caterer if you need access linked to your company account.
        </p>
      ) : orders.value.length === 0 ? (
        <div className="mt-8 rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-8 text-center">
          <p className="text-sm text-[var(--portal-muted)]">No catering orders have been placed for your company yet.</p>
          <Link href="/order" className="btn btn-primary mt-4 inline-flex no-underline">Place your first order</Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4">
          {orders.value.map((order) => (
            <li
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-5"
            >
              <div>
                <p className="font-[var(--font-sora)] text-lg font-bold text-[var(--portal-fg)]">
                  {order.venue}
                </p>
                <p className="mt-1 text-sm text-[var(--portal-muted)]">
                  {new Date(order.deliverByAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                  {" · "}
                  {order.guestCount} guests · {order.serviceStyle.replaceAll("_", " ")} ·{" "}
                  <span className="capitalize">{order.status.replaceAll("_", " ")}</span>
                </p>
              </div>
              <div className="flex items-center gap-4 text-right">
                <div>
                  <p className="font-[var(--font-sora)] text-lg font-extrabold text-[var(--portal-fg)]">
                    ${dollars(order.totalCents)}
                  </p>
                  <p className="text-xs text-[var(--portal-muted)]">
                    {order.balanceCents > 0 ? `Balance due: $${dollars(order.balanceCents)}` : "Paid in full"}
                  </p>
                </div>
                {order.guestToken ? (
                  <Link
                    href={`/order/confirmed/${order.guestToken}`}
                    className="btn border border-[var(--portal-line)] text-xs text-[var(--portal-fg)] no-underline hover:bg-white/10"
                  >
                    Details
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </PortalShell>
  );
}

export default function MyOrdersPage() {
  return (
    <Suspense
      fallback={
        <PortalShell nav={false}>
          <p className="text-sm text-[var(--portal-muted)]">Loading orders…</p>
        </PortalShell>
      }
    >
      <MyOrdersContent />
    </Suspense>
  );
}
