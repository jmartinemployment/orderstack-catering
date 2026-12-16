import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "accent" | "info" | "success" | "warn" | "danger";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-[var(--line)] bg-[var(--surface-alt)] text-[var(--ink)]",
  accent: "border-[#C83803] bg-[#C83803]/20 text-[var(--ink)]",
  info: "border-[#025E73] bg-[#025E73]/30 text-[var(--ink)]",
  success: "border-[#2F6B3A] bg-[#2F6B3A]/25 text-[var(--ink)]",
  warn: "border-[#8C4E2A] bg-[#8C4E2A]/30 text-[var(--ink)]",
  danger: "border-[#8C2703] bg-[#8C2703]/30 text-[var(--ink)]",
};

export function Badge({ tone = "neutral", className, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-xs font-semibold leading-tight",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
