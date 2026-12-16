import { Suspense } from "react";
import { cookies } from "next/headers";
import { StaffPage } from "@/app/staff/staff-page";
import { importCsvAction, saveSupplierAction } from "@/app/staff/suppliers/actions";
import { dollars } from "@/lib/catering-api";
import { listPortalSuppliers, listSupplierTemplates } from "@/lib/catering-suppliers";
import { fieldLabel, formatOrderingMode } from "@/lib/supplier-types";
import { readSession } from "@/lib/session";
import { friendlyError } from "@/lib/user-errors";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

async function SuppliersContent({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <Alert tone="warn">Sign in to configure food suppliers.</Alert>;

  const [templatesRes, suppliersRes] = await Promise.all([
    listSupplierTemplates(session.accessToken),
    listPortalSuppliers(session.accessToken),
  ]);

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Alert tone="info">{notice}</Alert> : null}

      <Card className="p-6">
        <h2 className="font-[var(--font-sora)] text-xl font-bold">Configured Portal Suppliers</h2>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Customize account numbers, ship-to kitchen docks, order emails, or HTTPS API credentials. Online ordering
          unlocks automatically once every required field is complete.
        </p>

        {!suppliersRes.ok ? (
          <Alert tone="error" className="mt-4">{friendlyError(suppliersRes.status, "load suppliers", suppliersRes.detail)}</Alert>
        ) : suppliersRes.value.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--ink-soft)]">No suppliers configured yet. Pick a common foodservice purveyor below or add a custom supplier.</p>
        ) : (
          <div className="mt-5 grid gap-5">
            {suppliersRes.value.map((sup) => (
              <div key={sup.id} className="rounded-md border border-[var(--line)] bg-[var(--surface-alt)]/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-[var(--font-sora)] text-lg font-bold">{sup.displayName}</h3>
                    <p className="text-xs text-[var(--ink-soft)]">
                      {formatOrderingMode(sup.orderingMode)} · Min order ${dollars(sup.minimumOrderCents)}
                      {sup.cutoffTime ? ` · Cutoff ${sup.cutoffTime}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sup.onlineOrderingEnabled && sup.readiness.ready ? (
                      <Badge tone="success">Online Ordering Ready</Badge>
                    ) : (
                      <Badge tone="warn">Setup Incomplete for Online Ordering</Badge>
                    )}
                    {sup.hasCredentials ? <Badge tone="info">API Key Sealed</Badge> : null}
                  </div>
                </div>

                {sup.readiness.missingFields.length > 0 ? (
                  <Alert tone="warn" className="mt-3">
                    Required for online ordering:{" "}
                    <strong>{sup.readiness.missingFields.map(fieldLabel).join(", ")}</strong>
                  </Alert>
                ) : null}

                <form action={saveSupplierAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <input type="hidden" name="id" value={sup.id} />
                  <input type="hidden" name="templateSlug" value={sup.templateSlug ?? ""} />
                  <label className="grid gap-1 text-xs">
                    Display name
                    <input name="displayName" required defaultValue={sup.displayName} className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    Ordering channel
                    <select name="orderingMode" defaultValue={sup.orderingMode} className="h-9 rounded border border-[var(--line)] px-2 text-sm">
                      <option value="csv_order_guide">Order Guide CSV + Email PO</option>
                      <option value="email_po">Email PO</option>
                      <option value="api">Online API (HTTPS)</option>
                      <option value="edi">EDI 850/855 (HTTPS)</option>
                      <option value="manual">Manual / Pickup</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-xs">
                    Account number *
                    <input name="accountNumber" defaultValue={sup.accountNumber ?? ""} placeholder="e.g. SYS-305884" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    Order dispatch email
                    <input name="orderEmail" type="email" defaultValue={sup.orderEmail ?? ""} placeholder="orders@supplier.com" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    HTTPS ordering endpoint (API/EDI)
                    <input name="orderEndpointUrl" defaultValue={sup.orderEndpointUrl ?? ""} placeholder="https://api.supplier.com/orders" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    API / EDI token (stored encrypted)
                    <input name="apiCredentials" type="password" placeholder={sup.hasCredentials ? "•••••••• (leave blank to keep)" : "Paste API key or token"} className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs sm:col-span-2">
                    Kitchen ship-to address *
                    <input name="shipToAddress" defaultValue={sup.shipToAddress ?? ""} placeholder="1200 Brickell Ave, Dock B, Miami FL" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    Minimum order ($)
                    <input name="minimumOrderDollars" inputMode="decimal" defaultValue={dollars(sup.minimumOrderCents)} className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    Delivery days (comma-separated)
                    <input name="deliveryDays" defaultValue={sup.deliveryDays.join(", ")} placeholder="Mon, Wed, Fri" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs">
                    Order cutoff time
                    <input name="cutoffTime" defaultValue={sup.cutoffTime ?? ""} placeholder="16:00" className="h-9 rounded border border-[var(--line)] px-2 text-sm" />
                  </label>
                  <label className="flex items-center gap-2 text-xs sm:col-span-2 lg:col-span-3">
                    <input type="checkbox" name="onlineOrderingEnabled" defaultChecked={sup.onlineOrderingEnabled} className="h-4 w-4" />
                    Enable online purchase order submission for this supplier
                  </label>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <button type="submit" className="btn btn-primary">Save supplier</button>
                  </div>
                </form>

                <details className="mt-4 border-t border-[var(--line)] pt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)]">
                    Import Order Guide CSV (sku, name, pack_size, unit, case_price, allergens)
                  </summary>
                  <form action={importCsvAction} className="mt-3 grid gap-2">
                    <input type="hidden" name="supplierId" value={sup.id} />
                    <textarea
                      name="csv"
                      rows={4}
                      placeholder={"sku,name,pack_size,unit,case_price,allergens\nSYS-1001,Organic Chicken Breast,40 lb case,lb,142.50,\nSYS-2044,Aged Parmesan Wheel,10 lb,lb,89.00,Milk"}
                      className="rounded border border-[var(--line)] p-2 font-mono text-xs"
                    />
                    <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)] w-fit">
                      Import catalog rows
                    </button>
                  </form>
                </details>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="font-[var(--font-sora)] text-xl font-bold">Predefined Food Suppliers Directory</h2>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Add popular national foodservice distributors or custom local purveyors to your portal with pre-mapped online-ordering requirements.
        </p>
        {!templatesRes.ok ? (
          <Alert tone="error" className="mt-4">{friendlyError(templatesRes.status, "load supplier directory", templatesRes.detail)}</Alert>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templatesRes.value.map((tpl) => (
              <div key={tpl.slug} className="flex flex-col justify-between gap-3 rounded-md border border-[var(--line)] bg-[var(--surface-alt)]/30 p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-[var(--font-sora)] text-base font-bold">{tpl.displayName}</h3>
                    <Badge tone="neutral">{tpl.category}</Badge>
                  </div>
                  {tpl.deliveryNotes ? <p className="mt-2 text-xs text-[var(--ink-soft)]">{tpl.deliveryNotes}</p> : null}
                  <p className="mt-2 text-xs text-[var(--ink-soft)]">
                    Required for online ordering:{" "}
                    <span className="text-[var(--ink)]">{tpl.requiredFields.map(fieldLabel).join(", ")}</span>
                  </p>
                </div>
                <form action={saveSupplierAction}>
                  <input type="hidden" name="templateSlug" value={tpl.slug} />
                  <input type="hidden" name="displayName" value={tpl.displayName} />
                  <input type="hidden" name="orderingMode" value={tpl.orderingMode} />
                  <input type="hidden" name="minimumOrderDollars" value="0" />
                  <button type="submit" className="btn btn-primary w-full text-xs">
                    Add {tpl.displayName}
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Food Suppliers"
      lede="Connect predefined national distributors or local purveyors, manage required online-ordering fields, and sync order guides."
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <SuppliersContent searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
