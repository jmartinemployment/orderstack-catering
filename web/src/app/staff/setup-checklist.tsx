import Link from "next/link";
import type { SetupStep } from "@/lib/catering-api";

/**
 * The first sign-in checklist (Sprint 4.6): each step, done or not, linking to its page. Settings opens on it while a location has no
 * time zone.
 */
export function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <section id="setup" className="grid gap-3 rounded border-2 border-[#0B162A] p-4" aria-label="Finish setup">
      <p className="font-[var(--font-sora)] text-xl font-black text-[#0B162A]">Finish setup ({done} of {steps.length})</p>
      <ol className="grid gap-2">
        {steps.map((step, i) => (
          <li key={step.key} className="flex items-baseline gap-3 text-sm">
            <span aria-hidden className={step.done ? "text-[#0B162A]" : "text-black/40"}>{step.done ? "✓" : "○"}</span>
            <span className="w-5 text-black/60">{i + 1}.</span>
            <Link href={step.href} className={`font-semibold ${step.done ? "text-black/60 no-underline" : "text-[#0B162A]"}`}>{step.label}</Link>
            <span className="text-xs">{step.done ? "Done" : "Not done"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Today's banner (Sprint 4.6) until every setup step is done. */
export function SetupBanner({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((s) => s.done).length;
  if (steps.length === 0 || done === steps.length) return null;
  return (
    <p role="status" className="rounded border border-[#0B162A] px-3 py-2 text-sm">
      <Link href="/settings#setup" className="font-semibold text-[#0B162A]">Finish setup ({done} of {steps.length})</Link>
      {" "}· next: {steps.find((s) => !s.done)?.label}
    </p>
  );
}
