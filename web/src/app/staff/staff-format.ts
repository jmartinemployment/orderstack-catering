import { formatDay, formatWhen, localDay } from "@/lib/local-time";

export const statusLabel: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_production: "In production",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** A job's status in words. A pickup's `out_for_delivery` reads "Ready for pickup"; the stored value does not change (1.3). */
export function jobStatus(status: string, serviceStyle: string): string {
  if (status === "out_for_delivery" && serviceStyle === "pickup") return "Ready for pickup";
  return statusLabel[status] ?? words(status);
}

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
  delivered: "border-brand-delivered-green",
  completed: "border-dashed border-black/30",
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

/**
 * The day a quote sits on (1.5): its deliver-by in the location's zone, or the event date a guest asked for on /quote while the draft
 * has no time yet. Empty when neither is known.
 */
export function quoteDay(quote: { deliverByAt: string | null; eventDate?: string | null }, zone: string): string {
  if (quote.deliverByAt) return railDay(dayKey(quote.deliverByAt, zone));
  return quote.eventDate ? railDay(quote.eventDate) : "No date";
}

/** "11:30 am, Office, 40 guests, version 2"; a short request's draft names what is still to come. */
export function quoteDetail(
  quote: { deliverByAt: string | null; venue: string | null; guestCount: number | null; versionNumber: number },
  zone: string,
): string {
  if (!quote.deliverByAt && !quote.venue && quote.guestCount === null) return `Quote request, version ${quote.versionNumber}, to fill in`;
  const parts = [
    quote.deliverByAt ? when(quote.deliverByAt, zone) : "No time yet",
    quote.venue ?? "No venue yet",
    quote.guestCount === null ? "guests to confirm" : `${quote.guestCount} guests`,
    `version ${quote.versionNumber}`,
  ];
  return parts.join(", ");
}
