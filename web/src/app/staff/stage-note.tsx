export function StageNote({ title, body }: { title: string; body: string }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">{body}</p>
    </main>
  );
}
