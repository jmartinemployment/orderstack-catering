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
    <main className="flex flex-col gap-8 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="font-[var(--font-sora)] text-4xl font-black leading-[0.95] text-[#0B162A]">{title}</h1>
          {lede ? <p className="text-base">{lede}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-4">{action}</div> : null}
      </header>
      {children}
    </main>
  );
}
