"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  PayPalCardCvvField,
  PayPalCardExpiryField,
  PayPalCardFieldsProvider,
  PayPalCardNumberField,
  PayPalProvider,
  usePayPalCardFieldsOneTimePaymentSession,
} from "@paypal/react-paypal-js/sdk-v6";
import { captureCardCheckout, startCardCheckout } from "@/app/staff/jobs/[id]/money-actions";
import type { PosCheckout } from "@/lib/catering-ledger";

/**
 * A card taken by phone (Track P3.7). Staff type the card into PayPal's hosted fields: the number never reaches Geek-Cater, GeekAPI or
 * Geek-POS. Geek-POS opens the order for the business's own PayPal account; once PayPal approves the card, GeekAPI captures it.
 */
export function CardPayment({ jobId, defaultCents }: { jobId: string; defaultCents: number }) {
  const [amount, setAmount] = useState((defaultCents / 100).toFixed(2));
  const [checkout, setCheckout] = useState<PosCheckout | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const open = () =>
    start(async () => {
      const value = Math.round(Number(amount) * 100);
      const opened = await startCardCheckout(jobId, value);
      if (!opened.ok) setMessage(opened.message);
      else {
        setMessage(null);
        setCheckout(opened.checkout);
      }
    });

  if (!checkout) {
    return (
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Amount
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="h-10 w-32 rounded border border-black/10 px-2" />
        </label>
        <button type="button" onClick={open} disabled={pending} className="btn btn-primary">Take a card payment</button>
        {message ? <p role="alert" className="w-full text-sm text-[#8a2702]">{message}</p> : null}
      </div>
    );
  }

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
        <CardForm jobId={jobId} checkout={checkout} amount={amount} onDone={(text) => { setMessage(text); setCheckout(null); }} />
      </PayPalCardFieldsProvider>
      {message ? <p role="status" className="text-sm">{message}</p> : null}
    </PayPalProvider>
  );
}

function CardForm({ jobId, checkout, amount, onDone }: { jobId: string; checkout: PosCheckout; amount: string; onDone: (message: string) => void }) {
  const router = useRouter();
  const { submit, error } = usePayPalCardFieldsOneTimePaymentSession();
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  const charge = () =>
    start(async () => {
      setProblem(null);
      if (!checkout.providerOrderId) {
        setProblem("Geek-POS opened no PayPal order.");
        return;
      }
      try {
        await submit(checkout.providerOrderId);
      } catch (err) {
        setProblem(err instanceof Error ? err.message : "PayPal did not accept the card.");
        return;
      }
      const captured = await captureCardCheckout(jobId, checkout.sessionId);
      if (!captured.ok) {
        setProblem(captured.message);
        return;
      }
      onDone(captured.message);
      router.refresh();
    });

  return (
    <div className="grid max-w-md gap-2">
      <PayPalCardNumberField />
      <div className="grid grid-cols-2 gap-2">
        <PayPalCardExpiryField />
        <PayPalCardCvvField />
      </div>
      <button type="button" onClick={charge} disabled={pending} className="btn btn-primary w-fit">Charge ${amount}</button>
      {error || problem ? <p role="alert" className="text-sm text-[#8a2702]">{problem ?? error?.message}</p> : null}
    </div>
  );
}
