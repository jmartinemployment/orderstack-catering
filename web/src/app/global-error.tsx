"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" data-theme="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#0B162A] p-6 text-white">
        <div className="grid max-w-md gap-4 rounded-md border border-white/15 bg-[#132340] p-6">
          <h1 className="text-2xl font-extrabold">Geek-Cater encountered a problem</h1>
          <p className="text-sm text-white/75">The page could not finish loading. Reload to try again.</p>
          <button
            type="button"
            onClick={reset}
            className="w-fit rounded-[4px] bg-[#C83803] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8C4E2A]"
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
