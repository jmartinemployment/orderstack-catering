import { Suspense } from "react";
import { MenuEditor } from "@/app/staff/menu/menu-editor";

export default function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Menu</h1>
      <p className="text-sm text-zinc-500">A per-person item needs servings. A fixed item leaves servings blank. Saves send If-Match.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the menu…</p>}>
        <MenuEditor searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
