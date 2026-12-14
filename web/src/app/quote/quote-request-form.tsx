"use client";

import { useActionState } from "react";
import { requestGuestQuote, type QuoteRequestState } from "@/app/quote/actions";

const field = "h-11 rounded border border-[var(--guest-line)] bg-[var(--guest-field)] px-3 text-[var(--guest-fg)]";

const styles: [string, string][] = [
  ["not_sure", "Not sure"],
  ["pickup", "Pickup"],
  ["drop_off", "Drop-off"],
  ["buffet", "Buffet"],
  ["plated", "Plated"],
  ["on_site", "On-site"],
  ["party_room", "Party room"],
];

/**
 * The short quote request (blueprint 1.5): name, email, phone, company; event date and approximate guests; service style, including
 * "Not sure"; budget and message. No menu and no clock. A refused request keeps what the guest typed.
 */
export function QuoteRequestForm({ locationId, today }: { locationId: string; today: string }) {
  const [state, action, pending] = useActionState<QuoteRequestState, FormData>(requestGuestQuote, { error: null });

  if (state.thanks) {
    return (
      <p role="status" className="rounded border border-[var(--guest-line)] px-3 py-2 text-lg">
        {state.thanks}
      </p>
    );
  }

  return (
    <form action={action} className="grid gap-8">
      <input type="hidden" name="locationId" value={locationId} />
      {state.error ? (
        <p role="alert" className="rounded border border-[var(--guest-line)] px-3 py-2 font-semibold text-[var(--guest-bad)]">
          {state.error}
        </p>
      ) : null}

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-lg font-semibold">About you</legend>
        <label className="grid gap-1 text-sm">
          Name
          <input name="contactName" autoComplete="name" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Email
          <input name="contactEmail" type="email" autoComplete="email" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Phone
          <input name="contactPhone" type="tel" autoComplete="tel" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Company
          <input name="company" autoComplete="organization" className={field} />
        </label>
      </fieldset>

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-lg font-semibold">Your event</legend>
        <label className="grid gap-1 text-sm">
          Event date
          <input name="eventDate" type="date" min={today} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          About how many guests
          <input name="approximateGuests" type="number" min={1} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Service style
          <select name="serviceStyle" defaultValue="not_sure" className={field}>
            {styles.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-lg font-semibold">Budget and message</legend>
        <label className="grid gap-1 text-sm sm:max-w-xs">
          Budget
          <input name="budget" placeholder="$2,500" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          Message
          <textarea name="message" rows={4} className="rounded border border-[var(--guest-line)] bg-[var(--guest-field)] px-3 py-2 text-[var(--guest-fg)]" />
        </label>
      </fieldset>

      <button type="submit" disabled={pending} className="inline-flex h-11 w-fit items-center justify-center rounded bg-[var(--tenant-accent)] px-5 font-semibold text-[var(--tenant-on-accent)] hover:bg-[var(--tenant-accent-hover)] disabled:opacity-50">
        {pending ? "Sending…" : "Request a quote"}
      </button>
    </form>
  );
}
