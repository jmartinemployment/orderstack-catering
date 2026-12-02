import Link from "next/link";

export default function OrderPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Order now</h1>
      <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
        Guest ordering opens in Stage 3. The menu is already kept by staff.
      </p>
      <Link href="/" className="text-sm underline">
        Back to the restaurant
      </Link>
    </main>
  );
}
