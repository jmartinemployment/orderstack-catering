import { formatDay, formatWhen, localDay } from "@/lib/local-time";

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

/** A time in the location's zone ("11:30 am"), with its date when it is not on <paramref name="boardDay"/>. */
export function when(iso: string, zone: string, boardDay?: string): string {
  return formatWhen(iso, zone, boardDay);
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

/** The local date an instant falls on in the location's zone. */
export function dayKey(iso: string, zone: string): string {
  return localDay(iso, zone);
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

/** "Fri Dec 18" for a local date. */
export function dayLabel(isoDate: string): string {
  return formatDay(isoDate);
}

/** "Fri Dec 18" for a local date, on a rail. */
export function railDay(isoDate: string): string {
  return formatDay(isoDate);
}
