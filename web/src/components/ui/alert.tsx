import type { HTMLAttributes } from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

export type AlertTone = "info" | "success" | "warn" | "error";

const STYLES: Record<AlertTone, string> = {
  info: "border-[#025E73] bg-[#025E73]/20 text-[var(--ink)]",
  success: "border-[#2F6B3A] bg-[#2F6B3A]/20 text-[var(--ink)]",
  warn: "border-[#8C4E2A] bg-[#8C4E2A]/25 text-[var(--ink)]",
  error: "border-[#C83803] bg-[#C83803]/20 text-[var(--ink)]",
};

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warn: TriangleAlert,
  error: AlertCircle,
};

export function Alert({
  tone = "info",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: AlertTone }) {
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === "error" || tone === "warn" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-[4px] border px-3.5 py-2.5 text-sm", STYLES[tone], className)}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
