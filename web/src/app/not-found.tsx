import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center gap-4 px-6 py-12">
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">Not found</p>
      <h1 className="font-[var(--font-sora)] text-3xl font-extrabold text-[var(--ink)]">We could not find that page</h1>
      <p className="text-sm text-[var(--ink-soft)]">
        The link may have expired, or the portal address may not be verified yet.
      </p>
      <Link href="/" className="btn btn-primary no-underline">
        Go to Geek-Cater
      </Link>
    </main>
  );
}
