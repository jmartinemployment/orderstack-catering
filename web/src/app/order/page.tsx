import { Suspense } from "react";
import { OrderForm } from "@/app/order/order-form";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { SiteHero } from "@/app/site-hero";

export default function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ location?: string | string[] }>;
}) {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero
          path="/order"
          title="Order now"
          summary="No account needed. Choose pickup or delivery, your time, and your menu."
        />
        <section className="min-h-screen bg-[#023059] py-10 text-white [&_input]:bg-white [&_input]:text-black [&_p]:text-white [&_select]:bg-white [&_select]:text-black">
          <div className="container">
          <Suspense fallback={<p>Loading the menu…</p>}>
            <OrderForm searchParams={searchParams} />
          </Suspense>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
