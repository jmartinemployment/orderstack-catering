import { Suspense } from "react";
import { OrderForm } from "@/app/order/order-form";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

export default function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Order now</h1>
      <p className="text-sm text-zinc-500">No account. This becomes a job immediately.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the menu…</p>}>
        <OrderForm searchParams={searchParams} />
      </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
