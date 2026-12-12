"use server";

import { guestLocation, publicBusiness, requestQuote } from "@/lib/catering-public";

export interface QuoteRequestState {
  error: string | null;
  thanks?: string;
}

const TRY_AGAIN = "We couldn't send your request just now. Try again in a moment, or call us.";

/**
 * Sends a short quote request (blueprint 1.5). It becomes a lead and a draft on the business's /quotes, never a job. The thanks names
 * the guest's first name and the location's own reply time; with no reply time set, it promises none.
 */
export async function requestGuestQuote(_previous: QuoteRequestState, form: FormData): Promise<QuoteRequestState> {
  const business = await publicBusiness();
  if (!business.ok) return { error: TRY_AGAIN };
  const locationId = guestLocation(business.value, String(form.get("locationId") ?? ""));
  if (!locationId) return { error: "Choose a location." };
  const location = business.value.locations.find((place) => place.id === locationId);

  const text = (name: string) => String(form.get(name) ?? "").trim() || null;
  const contactName = text("contactName");
  if (!contactName) return { error: "Tell us your name." };
  const eventDate = text("eventDate");
  if (eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return { error: "Pick the event date from the calendar." };
  const guestsRaw = text("approximateGuests");
  if (guestsRaw && !/^[1-9]\d*$/.test(guestsRaw)) return { error: "Guests is a whole number, at least 1." };

  const saved = await requestQuote({
    locationId,
    contactName,
    contactEmail: text("contactEmail"),
    contactPhone: text("contactPhone"),
    company: text("company"),
    eventDate,
    approximateGuests: guestsRaw ? Number(guestsRaw) : null,
    serviceStyle: text("serviceStyle"),
    budget: text("budget"),
    message: text("message"),
  });
  if (!saved.ok) return { error: saved.status === 400 ? saved.detail : TRY_AGAIN };

  const first = contactName.split(/\s+/)[0];
  const reply = location?.quoteReplyTime?.trim();
  return { error: null, thanks: reply ? `Thanks, ${first}. We'll reply within ${reply}.` : `Thanks, ${first}. We'll be in touch.` };
}
