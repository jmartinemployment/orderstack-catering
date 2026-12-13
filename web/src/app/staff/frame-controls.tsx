"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { chooseFrameLocation, openNotification, readAllNotifications } from "@/app/staff/frame-actions";

interface FrameNotification {
  id: string;
  title: string;
  detail: string | null;
  jobId: string | null;
  /** Sprint 6: a proposal notification opens its quote. */
  quoteId?: string | null;
  createdAt: string;
  read: boolean;
}

function useBack(): string {
  const path = usePathname();
  const query = useSearchParams().toString();
  return query ? `${path}?${query}` : path;
}

function ago(value: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

/** New ▾ (Sprint 2.1): a phone order, a quote, or a customer. */
export function NewMenu() {
  return (
    <details className="relative">
      <summary className="flex h-10 cursor-pointer list-none items-center rounded bg-[#0B162A] px-3 text-sm font-semibold text-white">+ New ▾</summary>
      <ul className="absolute right-0 top-11 z-30 w-48 rounded border border-black/15 bg-white p-1 text-sm shadow-lg">
        <li><Link href="/jobs/new" className="block rounded px-3 py-2 no-underline hover:bg-black/5">Phone order</Link></li>
        <li><Link href="/quotes/new" className="block rounded px-3 py-2 no-underline hover:bg-black/5">Quote</Link></li>
        <li><Link href="/accounts?new=1" className="block rounded px-3 py-2 no-underline hover:bg-black/5">Customer</Link></li>
      </ul>
    </details>
  );
}

/** The bell (Sprint 2.1): this person's unread count and the newest notifications. Opening one marks it read. */
export function NotificationsMenu({ unread, items }: { unread: number; items: FrameNotification[] }) {
  const back = useBack();
  return (
    <details className="relative">
      <summary
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        className="flex h-10 cursor-pointer list-none items-center gap-1 rounded border border-black/15 bg-white px-3 text-sm text-[#0B162A]"
      >
        <span aria-hidden>🔔</span>
        {unread ? <span className="rounded-full bg-[#C83803] px-1.5 text-xs font-bold text-white">{unread}</span> : null}
      </summary>
      <div className="absolute right-0 top-11 z-30 w-80 rounded border border-black/15 bg-white p-2 text-sm shadow-lg">
        {items.length === 0 ? <p className="px-2 py-1">No notifications yet.</p> : null}
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="jobId" value={item.jobId ?? ""} />
                <input type="hidden" name="quoteId" value={item.quoteId ?? ""} />
                <button type="submit" className="block w-full rounded px-2 py-1.5 text-left hover:bg-black/5">
                  <span className={`block ${item.read ? "text-black/70" : "font-semibold text-[#0B162A]"}`}>
                    {item.read ? null : <span className="sr-only">Unread: </span>}
                    {item.title}
                  </span>
                  <span className="block text-xs text-black/70">{[item.detail, ago(item.createdAt)].filter(Boolean).join(" · ")}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
        {unread ? (
          <form action={readAllNotifications} className="border-t border-black/10 pt-1">
            <input type="hidden" name="back" value={back} />
            <button type="submit" className="px-2 py-1 text-xs font-semibold text-[#0B162A]">Mark all read</button>
          </form>
        ) : null}
      </div>
    </details>
  );
}

/** Shown only when the business has more than one location; it sets the location and its time zone for every staff page. */
export function LocationSwitcher({ locations, current }: { locations: { id: string; name: string }[]; current: string | null }) {
  const back = useBack();
  return (
    <form action={chooseFrameLocation} className="flex items-center gap-1">
      <input type="hidden" name="back" value={back} />
      <label className="sr-only" htmlFor="frame-location">Location</label>
      <select
        id="frame-location"
        name="location"
        defaultValue={current ?? ""}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-10 rounded border border-black/15 bg-white px-2 text-sm"
      >
        {current ? null : <option value="">Location</option>}
        {locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
      </select>
      <noscript><button type="submit" className="text-sm">Go</button></noscript>
    </form>
  );
}
