"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const KEY = "geek-cater.calendar.view";
const VIEWS = ["month", "week", "day", "list"];

/**
 * Sprint 8.1: the last calendar view is remembered in this browser as a convenience only. A link that names its view wins and is
 * remembered; the bare /calendar opens the remembered view. Storage that is missing or blocked changes nothing.
 */
export function ViewMemory({ view, explicit, query }: { view: string; explicit: boolean; query: string }) {
  const router = useRouter();
  useEffect(() => {
    try {
      if (explicit) {
        window.localStorage.setItem(KEY, view);
        return;
      }
      const saved = window.localStorage.getItem(KEY);
      if (saved && saved !== view && VIEWS.includes(saved)) router.replace(`/calendar?${query ? `${query}&` : ""}view=${saved}`);
    } catch {
      // Private windows and blocked storage: the calendar opens on its default view.
    }
  }, [view, explicit, query, router]);
  return null;
}
