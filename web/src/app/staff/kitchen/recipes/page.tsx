import Link from "next/link";
import { Suspense } from "react";
import { RecipeEditor } from "@/app/staff/kitchen/recipes/recipe-editor";

export default function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Recipes</h1>
        <Link href="/kitchen" className="text-sm underline">Kitchen</Link>
      </div>
      <p className="text-sm text-zinc-500">A menu item has one recipe. Each prep item names a station. A line with no recipe stays on the kitchen board as Unassigned.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading recipes…</p>}>
        <RecipeEditor searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
