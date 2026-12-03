import { Suspense } from "react";
import { MenuEditor } from "@/app/staff/menu/menu-editor";
import { StaffPage } from "@/app/staff/staff-page";

export default function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Menu"
      lede="A per-person item needs servings. A fixed item leaves servings blank. Saves send If-Match."
    >
      <Suspense fallback={<p className="text-base">Loading the menu…</p>}>
        <MenuEditor searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
