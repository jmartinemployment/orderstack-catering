"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

interface Hit {
  id: string;
  title: string;
  detail: string | null;
  when?: string | null;
}

interface Results {
  accounts: Hit[];
  contacts: Hit[];
  jobs: Hit[];
  quotes: Hit[];
}

const GROUPS: { key: keyof Results; label: string; href: (id: string) => string }[] = [
  { key: "accounts", label: "Customers", href: (id) => `/accounts/${encodeURIComponent(id)}` },
  { key: "contacts", label: "Contacts", href: (id) => `/accounts/${encodeURIComponent(id)}` },
  { key: "jobs", label: "Jobs", href: (id) => `/jobs/${id}` },
  { key: "quotes", label: "Quotes", href: (id) => `/quotes/${id}` },
];

function whenLabel(value: string | null | undefined, timeZone: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: timeZone ?? undefined });
}

/** Accessible combobox search ("/" shortcut, ArrowUp/ArrowDown/Enter/Escape, proper role="option" & aria-activedescendant). */
export function SearchBox({ timeZone }: { timeZone: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [found, setResults] = useState<Results | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) {
          setError(response.status === 401 ? "Sign in again to search." : "Search is not available right now.");
          setResults(null);
          return;
        }
        setError(null);
        setResults((await response.json()) as Results);
        setActiveIndex(0);
        setOpen(true);
      } catch {
        // Newer search superseded this request.
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const results = query.trim().length >= 2 ? found : null;
  const flatItems = useMemo(() => {
    if (!results) return [];
    const list: { optionId: string; href: string }[] = [];
    for (const g of GROUPS) {
      for (const hit of results[g.key]) {
        list.push({ optionId: `${listId}-${g.key}-${hit.id}-${list.length}`, href: g.href(hit.id) });
      }
    }
    return list;
  }, [results, listId]);

  const empty = results && flatItems.length === 0;
  const activeOptionId = activeIndex >= 0 && activeIndex < flatItems.length ? flatItems[activeIndex].optionId : undefined;

  return (
    <div className="relative w-full max-w-md">
      <label htmlFor={`${listId}-input`} className="sr-only">Search customers, jobs and quotes</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]" aria-hidden />
      <input
        ref={input}
        id={`${listId}-input`}
        type="search"
        value={query}
        autoComplete="off"
        placeholder="Search customers, jobs, quotes ( / )"
        role="combobox"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-expanded={open && !!results}
        aria-activedescendant={open ? activeOptionId : undefined}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && flatItems.length > 0) {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((prev) => (prev + 1) % flatItems.length);
          } else if (event.key === "ArrowUp" && flatItems.length > 0) {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
          } else if (event.key === "Enter" && flatItems.length > 0) {
            event.preventDefault();
            const chosen = flatItems[activeIndex >= 0 ? activeIndex : 0];
            if (chosen) {
              setOpen(false);
              router.push(chosen.href);
            }
          } else if (event.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
        className="h-9 w-full rounded-[4px] border border-[var(--line)] bg-[var(--field-bg)] pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
      />
      {open && (results || error) ? (
        <div id={listId} role="listbox" className="absolute left-0 right-0 top-11 z-40 max-h-[70vh] overflow-y-auto rounded-md border border-[var(--line)] bg-[var(--surface)] p-2 text-sm text-[var(--ink)] shadow-xl">
          {error ? <p role="alert" className="px-2 py-1 text-[var(--accent)]">{error}</p> : null}
          {empty ? <p className="px-2 py-1 text-[var(--ink-soft)]">Nothing matches &ldquo;{query.trim()}&rdquo;.</p> : null}
          {results ? (() => {
            let idx = 0;
            return GROUPS.filter((g) => results[g.key].length > 0).map((g) => (
              <div key={g.key} className="py-1">
                <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{g.label}</p>
                <ul className="grid gap-0.5">
                  {results[g.key].map((hit) => {
                    const currentIdx = idx++;
                    const optionId = `${listId}-${g.key}-${hit.id}-${currentIdx}`;
                    const selected = currentIdx === activeIndex;
                    return (
                      <li key={optionId} id={optionId} role="option" aria-selected={selected}>
                        <Link
                          href={g.href(hit.id)}
                          onClick={() => setOpen(false)}
                          className={`block rounded px-2 py-1.5 no-underline ${selected ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface-hover)]"}`}
                        >
                          <span className="block font-semibold text-[var(--ink)]">{hit.title}</span>
                          <span className="block text-xs text-[var(--ink-soft)]">
                            {[whenLabel(hit.when, timeZone), hit.detail].filter(Boolean).join(" · ") || "\u00A0"}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {g.key === "jobs" || g.key === "quotes" ? (
                  <Link
                    href={`/${g.key}?q=${encodeURIComponent(query.trim())}`}
                    onClick={() => setOpen(false)}
                    className="block px-2 py-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    See all {g.label.toLowerCase()}
                  </Link>
                ) : null}
              </div>
            ));
          })() : null}
        </div>
      ) : null}
    </div>
  );
}
