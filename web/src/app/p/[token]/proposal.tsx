import { notFound } from "next/navigation";
import { acceptLink } from "@/app/p/[token]/actions";
import { openProposal, publicBusiness } from "@/lib/catering-public";
import { choiceText } from "@/lib/choices";

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent = (ppm: number) => `${(ppm / 10000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}%`;

/**
 * The proposal link (blueprint 1.6): the business's name and logo, the lines with their totals ("Lomo Saltado tray … 4 × $85.00 …
 * $340.00"), the totals block (food, delivery, tax, total, per guest), and the terms and cancellation policy. The amounts and terms are
 * what was frozen on this version when it was sent; the name and logo are the business's current ones.
 */
export async function Proposal({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return <p role="alert">That link does not exist.</p>;
  const [proposal, business] = await Promise.all([openProposal(token), publicBusiness()]);
  // A host that serves no business, or a link that belongs to another business's host, is simply not found.
  if (!proposal.ok && proposal.status === 404) notFound();
  if (!proposal.ok) return <p role="alert">This proposal could not be opened right now. Please try again in a moment.</p>;
  const row = proposal.value;
  const brand = business.ok ? business.value.brand : null;
  const totals = row.money;
  return (
    <div className="flex flex-col gap-8">
      {notice ? <p role="status" className="rounded border border-white/30 px-3 py-2 text-sm">{notice}</p> : null}

      <header className="flex items-center gap-4">
        {brand?.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link to the business's own logo
          <img src={brand.logoUrl} alt="" className="h-16 w-auto rounded bg-white p-1" />
        ) : null}
        <div>
          {brand ? <p className="text-2xl font-semibold">{brand.displayName}</p> : null}
          <p className="text-sm opacity-80">Proposal, version {row.versionNumber}, for {row.guestCount} guests at {row.venue}</p>
        </div>
      </header>

      {row.clientNote ? <p className="whitespace-pre-line">{row.clientNote}</p> : null}
      {row.dietaryNeeds && row.dietaryNeeds.length > 0 ? (
        <section>
          <p className="text-sm opacity-80">Allergens and dietary needs</p>
          <ul className="text-sm">
            {row.dietaryNeeds.map((need, i) => (
              <li key={i}>{need.guests} {need.guests === 1 ? "guest" : "guests"}: {need.need}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <table className="w-full text-left tabular-nums">
        <thead className="text-sm opacity-80">
          <tr>
            <th className="py-1 font-normal">Item</th>
            <th className="py-1 text-right font-normal">Quantity</th>
            <th className="py-1 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {row.lines.map((line) => (
            <tr key={line.id} className="border-t border-white/20">
              <td className="py-2">
                {line.name}
                {(line.choices ?? []).map((choice) => <span key={choice.groupId} className="block text-sm opacity-80">{choiceText(choice)}</span>)}
              </td>
              <td className="py-2 text-right">{line.quantity} × {money(line.unitPriceCents)}</td>
              <td className="py-2 text-right">{money(line.quantity * line.unitPriceCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {totals ? (
        <dl className="ml-auto grid w-full max-w-sm gap-1 tabular-nums">
          <div className="flex justify-between"><dt>Food</dt><dd>{money(totals.subtotalCents)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{money(totals.deliveryFeeCents)}</dd></div>
          <div className="flex justify-between">
            <dt>{totals.taxRatePpm === null ? "Tax" : `Tax (${percent(totals.taxRatePpm)})`}</dt>
            <dd>{money(totals.taxCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-white/30 pt-1 text-lg font-semibold"><dt>Total</dt><dd>{money(totals.totalCents)}</dd></div>
          <div className="flex justify-between text-sm"><dt>Per guest</dt><dd>{money(totals.perGuestCents)}</dd></div>
        </dl>
      ) : null}

      {row.terms ? (
        <details className="rounded border border-white/30 px-4 py-3">
          <summary className="cursor-pointer font-semibold">Terms and cancellation policy</summary>
          <p className="mt-3 whitespace-pre-line text-sm">{row.terms}</p>
        </details>
      ) : null}

      {row.refusal ? <p role="alert">{row.refusal}</p> : (
        <form action={acceptLink}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="bookingVersion" value={row.bookingVersion} />
          <button type="submit" className="btn btn-primary">Accept</button>
        </form>
      )}
    </div>
  );
}
