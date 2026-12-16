import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { StaffPage } from "@/app/staff/staff-page";
import {
  createPoAction,
  receivePoAction,
  saveIngredientAction,
  submitPoAction,
} from "@/app/staff/purchasing/actions";
import { dollars } from "@/lib/catering-api";
import { listIngredients, listPortalSuppliers, listPurchaseOrders } from "@/lib/catering-suppliers";
import { readSession } from "@/lib/session";
import { friendlyError } from "@/lib/user-errors";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

async function PurchasingContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "ingredients" ? "ingredients" : "orders";
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <Alert tone="warn">Sign in to manage purchasing and ingredients.</Alert>;

  const [suppliersRes, posRes, ingredientsRes] = await Promise.all([
    listPortalSuppliers(session.accessToken),
    listPurchaseOrders(session.accessToken),
    listIngredients(session.accessToken),
  ]);

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Alert tone="info">{notice}</Alert> : null}

      <nav aria-label="Purchasing sections" className="flex flex-wrap gap-1 border-b border-[var(--line)] pb-2">
        <Link
          href="/purchasing?tab=orders"
          className={cn(
            "rounded px-3 py-2 text-sm font-medium no-underline",
            tab === "orders" ? "bg-[#C83803] text-white" : "text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]",
          )}
        >
          Purchase Orders &amp; Receiving
        </Link>
        <Link
          href="/purchasing?tab=ingredients"
          className={cn(
            "rounded px-3 py-2 text-sm font-medium no-underline",
            tab === "ingredients" ? "bg-[#C83803] text-white" : "text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]",
          )}
        >
          Ingredients, Costing &amp; Allergens
        </Link>
      </nav>

      {tab === "orders" ? (
        <>
          <Card className="p-6">
            <h2 className="font-[var(--font-sora)] text-xl font-bold">New Purchase Order</h2>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              Draft a supplier purchase order for upcoming events, submit online once supplier fields are verified, and match invoices on receiving.
            </p>
            <form action={createPoAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="grid gap-1 text-xs">
                Food supplier
                <select name="portalSupplierId" required className="h-9 rounded border border-[var(--line)] px-2 text-sm">
                  <option value="">Choose supplier</option>
                  {suppliersRes.ok
                    ? suppliersRes.value.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.displayName} {s.onlineOrderingEnabled && s.readiness.ready ? "(Online Ready)" : "(Setup Incomplete)"}
                        </option>
                      ))
                    : null}
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                Requested delivery date
                <input name="requestedDeliveryDate" type="date" required className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                SKU / item code
                <input name="sku" placeholder="SYS-1001" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Item description
                <input name="description" required placeholder="Organic Chicken Breast (40 lb case)" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Quantity
                <input name="quantityOrdered" type="number" step="0.5" min="0.5" required defaultValue={1} className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Unit price ($)
                <input name="unitPriceDollars" inputMode="decimal" required placeholder="142.50" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs sm:col-span-2 lg:col-span-3">
                Delivery notes
                <input name="notes" placeholder="Deliver before 7:00 AM to Kitchen Dock B" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <div className="sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn btn-primary">Create draft PO</button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="font-[var(--font-sora)] text-xl font-bold">Purchase Orders</h2>
            {!posRes.ok ? (
              <Alert tone="error" className="mt-4">{friendlyError(posRes.status, "load purchase orders", posRes.detail)}</Alert>
            ) : posRes.value.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--ink-soft)]">No purchase orders created yet.</p>
            ) : (
              <div className="mt-4 grid gap-4">
                {posRes.value.map((po) => (
                  <div key={po.id} className="rounded-md border border-[var(--line)] bg-[var(--surface-alt)]/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-[var(--font-sora)] text-base font-bold">
                          {po.poNumber} · {po.supplierName}
                        </p>
                        <p className="text-xs text-[var(--ink-soft)]">
                          Delivery {po.requestedDeliveryDate} · Subtotal ${dollars(po.subtotalCents)}
                          {po.externalConfirmationId ? ` · Confirmation ${po.externalConfirmationId}` : ""}
                        </p>
                      </div>
                      <Badge tone={po.status === "received" ? "success" : po.status === "submitted" ? "info" : "neutral"}>
                        {po.status}
                      </Badge>
                    </div>
                    <ul className="mt-3 space-y-1 border-t border-[var(--line)] pt-2 text-xs text-[var(--ink-soft)]">
                      {po.lines.map((l) => (
                        <li key={l.id}>
                          {l.quantityOrdered} × [{l.sku}] {l.description} (${dollars(l.unitPriceCents)} ea)
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-[var(--line)] pt-3">
                      {po.status === "draft" ? (
                        <form action={submitPoAction}>
                          <input type="hidden" name="id" value={po.id} />
                          <button type="submit" className="btn btn-primary text-xs">Submit online PO</button>
                        </form>
                      ) : null}
                      {po.status !== "received" && po.status !== "cancelled" ? (
                        <form action={receivePoAction} className="flex flex-wrap items-end gap-2">
                          <input type="hidden" name="id" value={po.id} />
                          <label className="grid gap-1 text-xs">
                            Invoice #
                            <input name="invoiceNumber" placeholder="INV-8821" className="h-8 w-28 rounded border border-[var(--line)] px-2 text-xs" />
                          </label>
                          <label className="grid gap-1 text-xs">
                            Invoice total ($)
                            <input name="invoiceTotalDollars" defaultValue={dollars(po.subtotalCents)} className="h-8 w-24 rounded border border-[var(--line)] px-2 text-xs" />
                          </label>
                          <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)]">
                            Record 3-way receive
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      ) : (
        <div className="flex flex-col gap-6">
          <Card className="p-6">
            <h2 className="font-[var(--font-sora)] text-xl font-bold">Add Master Ingredient</h2>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              Track yield percentage, unit cost, and allergens so menu items automatically roll up food cost and allergen warnings.
            </p>
            <form action={saveIngredientAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="grid gap-1 text-xs">
                Ingredient name
                <input name="name" required placeholder="Organic Chicken Breast" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Unit
                <input name="defaultUnit" defaultValue="lb" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Unit cost ($)
                <input name="unitCostDollars" inputMode="decimal" required placeholder="3.55" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Yield (%)
                <input name="yieldPercent" type="number" min={1} max={100} defaultValue={100} className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                Contains allergens (comma-separated)
                <input name="allergens" placeholder="Milk, Wheat" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <label className="grid gap-1 text-xs">
                May contain (comma-separated)
                <input name="mayContainAllergens" placeholder="Tree Nuts" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
              </label>
              <div className="sm:col-span-2 lg:col-span-3">
                <button type="submit" className="btn btn-primary">Save ingredient</button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="font-[var(--font-sora)] text-xl font-bold">Ingredient Catalog</h2>
            {!ingredientsRes.ok ? (
              <Alert tone="error" className="mt-4">{friendlyError(ingredientsRes.status, "load ingredients", ingredientsRes.detail)}</Alert>
            ) : ingredientsRes.value.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--ink-soft)]">No ingredients recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {ingredientsRes.value.map((ing) => (
                  <li key={ing.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <span className="font-semibold">{ing.name}</span>{" "}
                      <span className="text-xs text-[var(--ink-soft)]">
                        ${dollars(ing.unitCostCents)}/{ing.defaultUnit} · {ing.yieldPercent}% yield
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ing.allergens.map((a) => (
                        <Badge key={a} tone="danger">Contains {a}</Badge>
                      ))}
                      {ing.mayContainAllergens.map((m) => (
                        <Badge key={m} tone="warn">May contain {m}</Badge>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function PurchasingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Purchasing & Costing"
      lede="Raise supplier purchase orders, record 3-way receiving, and manage ingredients for live food costing and allergen roll-up."
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <PurchasingContent searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
