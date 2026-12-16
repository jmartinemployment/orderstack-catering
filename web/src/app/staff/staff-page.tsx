import type { ReactNode } from "react";

export function StaffPage({
  title,
  lede,
  action,
  children,
}: {
  title: string;
  lede?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-8 lg:py-8">
      <header className="flex flex-col gap-4 border-b border-[var(--line)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="font-[var(--font-sora)] text-3xl font-extrabold leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
            {title}
          </h1>
          {lede ? <p className="max-w-3xl text-sm text-[var(--ink-soft)] sm:text-base">{lede}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 flex-wrap items-center gap-3">{action}</div> : null}
      </header>
      {children}
    </main>
  );
}
