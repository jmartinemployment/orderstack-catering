export default function SignedOutPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Signed out</h1>
      <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">The staff session on this browser has ended.</p>
      <a href="/api/auth/login" className="text-sm underline">
        Sign in again
      </a>
    </main>
  );
}
