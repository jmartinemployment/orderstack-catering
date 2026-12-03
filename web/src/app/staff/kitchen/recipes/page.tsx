import Link from "next/link";
import { Suspense } from "react";
import { RecipeEditor } from "@/app/staff/kitchen/recipes/recipe-editor";
import { StaffPage } from "@/app/staff/staff-page";

export default function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Recipes"
      lede="A menu item has one recipe. Each prep item names a station. A line with no recipe stays on the kitchen board as Unassigned."
      action={<Link className="font-semibold text-[#0B162A] no-underline" href="/kitchen">Kitchen</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading recipes…</p>}>
        <RecipeEditor searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
