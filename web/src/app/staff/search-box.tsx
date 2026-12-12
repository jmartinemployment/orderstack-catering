"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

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

/**
 * The staff frame's search (Sprint 2.1). "/" focuses it from anywhere but a text field; from two characters it finds customers,
 * contacts, jobs and quotes by name, phone, email or job number. Enter opens the first result.
 */
export function SearchBox({ timeZone }: { timeZone: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [found, setResults] = useState<Results | null>(null);
  const [open, setOpen] = useState(false);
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
    // Typing waits a moment so one search goes out per pause, not one per key.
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
        setOpen(true);
      } catch {
        // A newer search replaced this one.
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Under two characters nothing is searched, and an earlier answer is not shown.
  const results = query.trim().length >= 2 ? found : null;
  const first = results ? GROUPS.map((g) => (results[g.key][0] ? g.href(results[g.key][0].id) : null)).find(Boolean) : null;
  const empty = results && GROUPS.every((g) => results[g.key].length === 0);

  return (
    <div className="relative w-full max-w-xl">
      <label htmlFor={`${listId}-input`} className="sr-only">Search customers, jobs and quotes</label>
      <input
        ref={input}
        id={`${listId}-input`}
        type="search"
        value={query}
        autoComplete="off"
        placeholder="/  Search customers, jobs, quotes…"
        role="combobox"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-expanded={open && !!results}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && first) {
            event.preventDefault();
            setOpen(false);
            router.push(first);
          } else if (event.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
        className="h-10 w-full rounded border border-black/15 bg-white px-3 text-sm text-black"
      />
      {open && (results || error) ? (
        <div id={listId} role="listbox" className="absolute left-0 right-0 top-11 z-30 max-h-[70vh] overflow-y-auto rounded border border-black/15 bg-white p-2 text-sm text-black shadow-lg">
          {error ? <p role="alert" className="px-2 py-1">{error}</p> : null}
          {empty ? <p className="px-2 py-1">Nothing matches “{query.trim()}”.</p> : null}
          {results
            ? GROUPS.filter((g) => results[g.key].length > 0).map((g) => (
                <div key={g.key} className="py-1">
                  <p className="px-2 text-xs font-semibold uppercase tracking-wide text-black/60">{g.label}</p>
                  <ul>
                    {results[g.key].map((hit) => (
                      <li key={`${g.key}-${hit.id}-${hit.title}`}>
                        <Link href={g.href(hit.id)} onClick={() => setOpen(false)} className="block rounded px-2 py-1.5 no-underline hover:bg-black/5">
                          <span className="block font-semibold text-[#0B162A]">{hit.title}</span>
                          <span className="block text-xs text-black/70">
                            {[whenLabel(hit.when, timeZone), hit.detail].filter(Boolean).join(" · ") || " "}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {g.key === "jobs" || g.key === "quotes" ? (
                    <Link
                      href={`/${g.key}?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => setOpen(false)}
                      className="block px-2 py-1 text-xs font-semibold text-[#0B162A]"
                    >
                      See all {g.label.toLowerCase()}
                    </Link>
                  ) : null}
                </div>
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
}
