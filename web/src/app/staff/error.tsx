"use client";

import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function StaffError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-10">
      <h1 className="font-[var(--font-sora)] text-2xl font-extrabold text-[var(--ink)]">This workspace screen could not load</h1>
      <Alert tone="error">A temporary service issue interrupted this view. Your saved records are safe.</Alert>
      <div className="flex items-center gap-3">
        <Button onClick={reset}>Retry</Button>
        <Link href="/dashboard" className="text-sm font-semibold text-[var(--accent)] hover:underline">
          Back to Today
        </Link>
      </div>
    </main>
  );
}
