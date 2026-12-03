import { Suspense } from "react";
import { OrderForm } from "@/app/order/order-form";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { SiteHero } from "@/app/site-hero";

export default function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero
          path="/order"
          title="Order now"
          summary="No account. This becomes a job immediately."
        />
        <section className="container py-10">
          <Suspense fallback={<p>Loading the menu.</p>}>
            <OrderForm searchParams={searchParams} />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
