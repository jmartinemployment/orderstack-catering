import Link from "next/link";

export default function QuotePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Request a quote</h1>
      <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
        Guest quotes open in Stage 3. Staff quotes open in Stage 2.
      </p>
      <Link href="/" className="text-sm underline">
        Back to the restaurant
      </Link>
    </main>
  );
}
