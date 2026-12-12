import { Suspense } from "react";
import { MenuEditor } from "@/app/staff/menu/menu-editor";
import { StaffPage } from "@/app/staff/staff-page";

export default function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; location?: string | string[]; q?: string | string[]; storefront?: string | string[]; inactive?: string | string[]; edit?: string | string[] }>;
}) {
  return (
    <StaffPage title="Menu" lede="Each location's items by category: what they cost, what they contain, and whether guests can order them online.">
      <Suspense fallback={<p className="text-base">Loading the menu…</p>}>
        <MenuEditor searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
