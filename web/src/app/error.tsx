"use client";

import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center gap-4 px-6 py-12">
      <h1 className="font-[var(--font-sora)] text-3xl font-extrabold text-[var(--ink)]">Something went wrong</h1>
      <Alert tone="error">We could not load this page right now. Try again, or return to the home page.</Alert>
      <div className="flex items-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className="text-sm font-semibold text-[var(--accent)] hover:underline">
          Return home
        </Link>
      </div>
    </main>
  );
}
