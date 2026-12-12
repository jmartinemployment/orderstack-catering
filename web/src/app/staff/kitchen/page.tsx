import Link from "next/link";
import { Suspense } from "react";
import { KitchenBoard } from "@/app/staff/kitchen/kitchen-board";
import { LiveUpdates } from "@/app/staff/live-updates";
import { StaffPage } from "@/app/staff/staff-page";

export default function KitchenPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Kitchen"
      lede="Jobs are ordered by kitchen-ready time. Starting production does not change the revision."
      action={<Link className="font-semibold text-[#0B162A] no-underline" href="/kitchen/recipes">Recipes</Link>}
    >
      <LiveUpdates />
      <Suspense fallback={<p className="text-base">Loading the kitchen…</p>}>
        <KitchenBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
