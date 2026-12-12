"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface CustomerChoice {
  id: string;
  name: string;
  /** Name, email and phone of the customer and its contacts, for matching. */
  words: string[];
  line: string;
}

const digits = (value: string) => value.replace(/\D/g, "");

/**
 * Step 1 of the phone order (Sprint 2.6): search is the first focus. A name, an email or a phone number (any punctuation) finds the
 * customer; Enter opens the top match.
 */
export function CustomerSearch({ customers, hrefFor }: { customers: CustomerChoice[]; hrefFor: Record<string, string> }) {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const q = term.trim().toLowerCase();
  const qDigits = digits(q);
  const matches = q
    ? customers
        .filter((c) => c.words.some((word) => word.toLowerCase().includes(q) || (qDigits.length >= 3 && digits(word).includes(qDigits))))
        .slice(0, 8)
    : [];
  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-sm">
        <span className="sr-only">Search customers</span>
        <input
          autoFocus
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (matches[0]) router.push(hrefFor[matches[0].id]);
            }
          }}
          placeholder="Search name, phone, email…"
          className="h-11 w-full rounded border border-black/15 px-3"
        />
      </label>
      {q ? (
        <ul className="grid gap-1" aria-label="Matching customers">
          {matches.length === 0 ? <li className="text-sm">No customer matches. Use + New account below.</li> : null}
          {matches.map((c) => (
            <li key={c.id}>
              <Link href={hrefFor[c.id]} className="block rounded border border-black/10 px-3 py-2 text-sm no-underline">
                <span className="font-semibold text-[#0B162A]">{c.name}</span> <span>{c.line}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
