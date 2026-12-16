import { Suspense } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { OrderForm } from "@/app/order/order-form";

/** /order (blueprint Sprint 5.4–5.6): the storefront in three steps, framed by the business's own brand. */
export default function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ location?: string | string[]; again?: string | string[]; menu?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<PortalShell brand={null}><p>Loading the menu…</p></PortalShell>}>
      <OrderForm searchParams={searchParams} />
    </Suspense>
  );
}
