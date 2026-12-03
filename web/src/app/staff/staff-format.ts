export const statusLabel: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_production: "In production",
  out_for_delivery: "Out for delivery",
  cancelled: "Cancelled",
};

export function words(value: string): string {
  return value.replaceAll("_", " ");
}

export function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function who(row: { contactName: string | null; accountName: string | null; venue: string }): string {
  return row.contactName || row.accountName || row.venue || "Untitled";
}

export const statusTone: Record<string, string> = {
  draft: "border-brand-teak",
  confirmed: "border-brand-blue",
  in_production: "border-[#C83803]",
  out_for_delivery: "border-brand-ocean-blue",
  cancelled: "border-black/30",
};

export const quoteTone = "border-brand-teal-blue";

export function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

export function addDays(isoDate: string, delta: number): string {
  const [year, month, date] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

export function weekRange(isoDate: string): { start: string; end: string } {
  const [year, month, date] = isoDate.split("-").map(Number);
  const day = new Date(Date.UTC(year, month - 1, date));
  const start = addDays(isoDate, -day.getUTCDay());
  return { start, end: addDays(start, 6) };
}

export function dayLabel(isoDate: string): string {
  const [year, month, date] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, date)));
}

export function railDay(isoDate: string): string {
  const [year, month, date] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, date)));
}
