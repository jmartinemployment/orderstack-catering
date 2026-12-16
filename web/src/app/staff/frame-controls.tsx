"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Bell, ChevronDown, Plus } from "lucide-react";
import { chooseFrameLocation, openNotification, readAllNotifications } from "@/app/staff/frame-actions";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

interface FrameNotification {
  id: string;
  title: string;
  detail: string | null;
  jobId: string | null;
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

/** Accessible + New dropdown (only shown to SuperUser, Portal Admin, and Sales). */
export function NewMenu() {
  return (
    <DropdownMenu
      triggerLabel="Create new record"
      triggerClassName="inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[var(--accent)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
      panelClassName="w-48"
      trigger={
        <>
          <Plus className="h-4 w-4" aria-hidden />
          <span>New</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden />
        </>
      }
    >
      {(close) => (
        <ul className="grid gap-0.5">
          <li>
            <Link role="menuitem" href="/jobs/new" onClick={close} className="block rounded px-3 py-2 text-[var(--ink)] no-underline hover:bg-[var(--surface-hover)]">
              Phone order
            </Link>
          </li>
          <li>
            <Link role="menuitem" href="/quotes/new" onClick={close} className="block rounded px-3 py-2 text-[var(--ink)] no-underline hover:bg-[var(--surface-hover)]">
              Quote
            </Link>
          </li>
          <li>
            <Link role="menuitem" href="/accounts?new=1" onClick={close} className="block rounded px-3 py-2 text-[var(--ink)] no-underline hover:bg-[var(--surface-hover)]">
              Customer
            </Link>
          </li>
        </ul>
      )}
    </DropdownMenu>
  );
}

/** Accessible notifications dropdown replacing raw <details> + emoji bell. */
export function NotificationsMenu({ unread, items }: { unread: number; items: FrameNotification[] }) {
  const back = useBack();
  return (
    <DropdownMenu
      triggerLabel={unread ? `${unread} unread notifications` : "Notifications"}
      triggerClassName="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[var(--line)] bg-[var(--surface-alt)] px-3 text-sm text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)]"
      panelClassName="w-80 max-h-[70vh] overflow-y-auto"
      trigger={
        <>
          <Bell className="h-4 w-4" aria-hidden />
          {unread ? <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-xs font-bold leading-none text-white">{unread}</span> : null}
        </>
      }
    >
      {(close) => (
        <div>
          {items.length === 0 ? <p className="px-2.5 py-2 text-sm text-[var(--ink-soft)]">No notifications yet.</p> : null}
          <ul className="grid gap-0.5">
            {items.map((item) => (
              <li key={item.id}>
                <form action={openNotification} onSubmit={close}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="jobId" value={item.jobId ?? ""} />
                  <input type="hidden" name="quoteId" value={item.quoteId ?? ""} />
                  <button type="submit" role="menuitem" className="block w-full rounded px-2.5 py-2 text-left hover:bg-[var(--surface-hover)]">
                    <span className={`block ${item.read ? "text-[var(--ink-soft)]" : "font-semibold text-[var(--ink)]"}`}>
                      {item.read ? null : <span className="sr-only">Unread: </span>}
                      {item.title}
                    </span>
                    <span className="block text-xs text-[var(--ink-soft)]">{[item.detail, ago(item.createdAt)].filter(Boolean).join(" · ")}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
          {unread ? (
            <form action={readAllNotifications} onSubmit={close} className="mt-1 border-t border-[var(--line)] pt-1.5">
              <input type="hidden" name="back" value={back} />
              <button type="submit" className="px-2.5 py-1 text-xs font-semibold text-[var(--accent)] hover:underline">
                Mark all read
              </button>
            </form>
          ) : null}
        </div>
      )}
    </DropdownMenu>
  );
}

/** Auto-submitting location switcher when a portal has more than one kitchen/location. */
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
        className="h-9 rounded-[4px] border border-[var(--line)] bg-[var(--field-bg)] px-2.5 text-sm text-[var(--ink)]"
      >
        {current ? null : <option value="">Location</option>}
        {locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
      </select>
      <noscript><button type="submit" className="text-sm">Go</button></noscript>
    </form>
  );
}
