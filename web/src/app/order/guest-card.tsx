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
import { finishPayment, type CheckoutResult } from "@/app/order/actions";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/**
 * The guest pays (Sprint 5.6) in the provider's hosted card fields, for the business's own account: the card number never reaches this
 * site. Once the provider approves the card, the order is captured and settled; the answer goes back to checkout.
 */
export function GuestCard({ checkout, amountCents, orderId, token, onResult }: {
  checkout: { sessionId: string; providerOrderId: string | null; client: Record<string, string> };
  amountCents: number;
  orderId: string;
  token: string;
  onResult: (result: CheckoutResult) => void;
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
        <CardForm checkout={checkout} amountCents={amountCents} orderId={orderId} token={token} onResult={onResult} />
      </PayPalCardFieldsProvider>
    </PayPalProvider>
  );
}

function CardForm({ checkout, amountCents, orderId, token, onResult }: {
  checkout: { sessionId: string; providerOrderId: string | null };
  amountCents: number;
  orderId: string;
  token: string;
  onResult: (result: CheckoutResult) => void;
}) {
  const { submit, error } = usePayPalCardFieldsOneTimePaymentSession();
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  const pay = () =>
    start(async () => {
      setProblem(null);
      if (!checkout.providerOrderId) {
        setProblem("The payment could not start. Go back and place the order again.");
        return;
      }
      try {
        await submit(checkout.providerOrderId);
      } catch {
        setProblem("The card was not accepted. Check it, or try another card.");
        return;
      }
      onResult(await finishPayment(orderId, checkout.sessionId, token));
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
        {pending ? "Paying…" : `Pay ${money(amountCents)}`}
      </button>
      {error || problem ? <p role="alert" className="text-sm text-[var(--guest-bad)]">{problem ?? "The card fields could not load. Reload the page."}</p> : null}
    </div>
  );
}
