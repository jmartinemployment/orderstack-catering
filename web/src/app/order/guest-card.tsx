"use client";

import { useState, useTransition } from "react";
import {
  PayPalCardCvvField,
  PayPalCardExpiryField,
  PayPalCardFieldsProvider,
  PayPalCardNumberField,
  PayPalProvider,
  usePayPalCardFieldsOneTimePaymentSession,
} from "@paypal/react-paypal-js/sdk-v6";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/**
 * The guest pays (Sprint 5.6, and the proposal deposit in 6.9) in the provider's hosted card fields, for the business's own account: the
 * card number never reaches this site. Once the provider approves the card, <c>capture</c> captures and settles it, and its answer goes
 * to <c>onResult</c>.
 */
export function GuestCard<T>({ checkout, amountCents, capture, onResult, label }: {
  checkout: { sessionId: string; providerOrderId: string | null; client: Record<string, string> };
  amountCents: number;
  capture: (sessionId: string) => Promise<T>;
  onResult: (result: T) => void;
  label?: string;
}) {
  const client = checkout.client;
  return (
    <PayPalProvider
      clientId={client.clientId}
      components={["card-fields"]}
      pageType="checkout"
      environment={client.environment === "live" ? "production" : "sandbox"}
      partnerAttributionId={client.partnerAttributionId}
      merchantId={client.merchantId}
    >
      <PayPalCardFieldsProvider>
        <CardForm checkout={checkout} amountCents={amountCents} capture={capture} onResult={onResult} label={label} />
      </PayPalCardFieldsProvider>
    </PayPalProvider>
  );
}

function CardForm<T>({ checkout, amountCents, capture, onResult, label }: {
  checkout: { sessionId: string; providerOrderId: string | null };
  amountCents: number;
  capture: (sessionId: string) => Promise<T>;
  onResult: (result: T) => void;
  label?: string;
}) {
  const { submit, error } = usePayPalCardFieldsOneTimePaymentSession();
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  const pay = () =>
    start(async () => {
      setProblem(null);
      if (!checkout.providerOrderId) {
        setProblem("The payment could not start. Reload the page and try again.");
        return;
      }
      try {
        await submit(checkout.providerOrderId);
      } catch {
        setProblem("The card was not accepted. Check it, or try another card.");
        return;
      }
      onResult(await capture(checkout.sessionId));
    });

  return (
    <div className="grid max-w-md gap-2">
      <PayPalCardNumberField />
      <div className="grid grid-cols-2 gap-2">
        <PayPalCardExpiryField />
        <PayPalCardCvvField />
      </div>
      <button type="button" onClick={pay} disabled={pending}
        className="inline-flex h-11 w-fit items-center rounded bg-[var(--tenant-accent)] px-5 font-semibold text-[var(--tenant-on-accent)] hover:bg-[var(--tenant-accent-hover)] disabled:opacity-50">
        {pending ? "Paying…" : `${label ?? "Pay"} ${money(amountCents)}`}
      </button>
      {error || problem ? <p role="alert" className="text-sm text-[var(--guest-bad)]">{problem ?? "The card fields could not load. Reload the page."}</p> : null}
    </div>
  );
}
