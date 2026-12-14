import Link from "next/link";
import { Suspense } from "react";
import { KitchenBoard, type KitchenParams } from "@/app/staff/kitchen/kitchen-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function KitchenPage({ searchParams }: { searchParams: Promise<KitchenParams> }) {
  return (
    <StaffPage
      title="Kitchen"
      lede="Jobs by kitchen-ready time, or each prep item across the day by station. Starting production does not change the revision."
      action={<Link className="font-semibold text-[#0B162A] no-underline" href="/kitchen/recipes">Recipes</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading the kitchen…</p>}>
        <KitchenBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
