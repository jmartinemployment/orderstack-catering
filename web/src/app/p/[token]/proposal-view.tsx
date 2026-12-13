"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GuestCard } from "@/app/order/guest-card";
import { acceptAction, changeAction, depositCaptureAction, depositStartAction, priceAction } from "@/app/p/[token]/actions";
import { choiceText, choosePrompt, type ChoiceGroup, type ChoiceOption } from "@/lib/choices";
import type { AcceptWrite, DepositStart, ProposalOption, ProposalPage, ProposalPrice, SchedulePreview } from "@/lib/catering-public";
import { formatDay, formatTime, localDay } from "@/lib/local-time";

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent = (ppm: number) => `${(ppm / 10_000).toFixed(2).replace(/\.?0+$/, "")}%`;
const button = "inline-flex h-11 items-center rounded px-5 font-semibold disabled:opacity-50";
const primary = `${button} bg-[var(--tenant-accent)] text-[var(--tenant-on-accent)] hover:bg-[var(--tenant-accent-hover)]`;
const secondary = `${button} border border-[var(--guest-line)] text-[var(--guest-fg)]`;
const field = "h-11 rounded border border-[var(--guest-line)] bg-[var(--guest-field)] px-3 text-[var(--guest-fg)]";

type Picks = { optional: string[]; choices: Record<string, Record<string, string[]>> };

/** The picks a line saved: { groupId: [optionId] }. */
function savedPicks(option: ProposalOption): Picks {
  const choices: Picks["choices"] = {};
  for (const line of option.proposal.lines) {
    if (!option.groups.some((g) => g.lineId === line.id)) continue;
    choices[line.id] = Object.fromEntries((line.choices ?? []).map((c) => [c.groupId, c.picks.map((p) => p.id)]));
  }
  return { optional: [], choices };
}

function toWrite(picks: Picks): AcceptWrite["picks"] {
  return {
    optionalLineIds: picks.optional,
    choices: Object.entries(picks.choices).map(([lineId, groups]) => ({
      lineId,
      picks: Object.entries(groups).map(([groupId, optionIds]) => ({ groupId, optionIds })),
    })),
  };
}

/** "Friday, December 18 · delivered by 11:30 am · 40 guests · 1200 Brickell Ave". */
function eventLine(option: ProposalOption, zone: string): string {
  const p = option.proposal;
  const when = p.serviceStyle === "pickup" ? `ready for pickup at ${formatTime(p.deliverByAt, zone)}` : `delivered by ${formatTime(p.deliverByAt, zone)}`;
  return [formatDay(localDay(p.deliverByAt, zone)), when, `${p.guestCount} guests`, p.venue].filter(Boolean).join(" · ");
}

/** "Payments: 25% deposit $206.81 due on acceptance · balance due Dec 15". */
function paymentsLine(schedule: SchedulePreview, zone: string): string {
  const parts: string[] = [];
  if (schedule.depositCents > 0) {
    parts.push(`${schedule.depositPpm ? `${percent(schedule.depositPpm)} deposit` : "Deposit"} ${money(schedule.depositCents)} due on acceptance`);
  }
  if (schedule.balanceCents > 0) {
    parts.push(`balance ${money(schedule.balanceCents)} due ${schedule.balanceDueAt ? formatDay(localDay(schedule.balanceDueAt, zone)) : "before the event"}`);
  }
  return parts.length ? `Payments: ${parts.join(" · ")}` : "";
}

/** What each state of the link says (Sprint 6.5), naming the business and no system. */
function stateMessage(page: ProposalPage, business: string, zone: string): string | null {
  const ended = (iso: string | null) => (iso ? formatDay(localDay(new Date(new Date(iso).getTime() - 60_000).toISOString(), zone)) : "");
  switch (page.state) {
    case "superseded": return `This link is for an earlier version. Ask ${business} for the current proposal.`;
    case "expired": return `This proposal expired on ${ended(page.expiresAt)}. Ask ${business} to send a new one.`;
    case "revoked": return "This link is no longer active.";
    case "locked": return page.choicesLockAt
      ? `Choices closed on ${formatDay(localDay(page.choicesLockAt, zone))}. Ask for a change if you need something different.`
      : null;
    default: return null;
  }
}

function GroupPicker({ group, picked, disabled, onChange }: {
  group: ChoiceGroup;
  picked: string[];
  disabled: boolean;
  onChange: (ids: string[]) => void;
}) {
  const single = group.max === 1;
  const toggle = (option: ChoiceOption) => {
    if (single) return onChange([option.id]);
    if (picked.includes(option.id)) return onChange(picked.filter((id) => id !== option.id));
    if (picked.length >= group.max) return;
    onChange([...picked, option.id]);
  };
  const missing = Math.max(0, group.min - picked.length);
  return (
    <fieldset className="mt-1 grid gap-1 text-sm" disabled={disabled}>
      <legend className="font-semibold">
        {group.name}, {choosePrompt(group).toLowerCase()}
        {missing > 0 ? <span className="ml-2 font-normal text-[var(--guest-warn)]">still to choose</span> : null}
      </legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {group.options.map((option) => (
          <label key={option.id} className="flex items-center gap-2">
            <input type={single ? "radio" : "checkbox"} checked={picked.includes(option.id)} onChange={() => toggle(option)}
              disabled={disabled || (!single && !picked.includes(option.id) && picked.length >= group.max)} />
            {option.name}{option.priceChangeCents ? ` (${option.priceChangeCents > 0 ? "+" : "−"}${money(Math.abs(option.priceChangeCents))})` : ""}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The proposal page (Sprint 6): option tabs, the lines with optional items and "Choose 2" groups, the total as the client picks, the
 * payment schedule, the terms, Accept with a typed name and "I accept version N and its terms", Ask for a change, the PDF, and after
 * accepting, the deposit due on acceptance. Staff preview (6.7) renders the same page with every control inert.
 */
export function ProposalView({ token, page, business, cardPayments, preview = false }: {
  token: string | null;
  page: ProposalPage;
  business: string;
  cardPayments: boolean;
  preview?: boolean;
}) {
  const router = useRouter();
  const zone = page.timeZone ?? "UTC";
  const acceptedIndex = page.options.findIndex((o) => o.state === "accepted");
  const [tab, setTab] = useState(acceptedIndex >= 0 ? acceptedIndex : 0);
  const option = page.options[tab] ?? page.options[0];
  const [picksByTab, setPicksByTab] = useState<Record<number, Picks>>({});
  const picks = picksByTab[tab] ?? savedPicks(option);
  const house = option.houseGratuity?.ratePpm ?? 0;
  const [gratuityByTab, setGratuityByTab] = useState<Record<number, string>>({});
  const gratuity = gratuityByTab[tab] ?? (house ? String(house / 10_000) : "");
  const [prices, setPrices] = useState<Record<number, ProposalPrice | null>>({});
  const price = prices[tab] ?? null;
  const [name, setName] = useState(page.clientName ?? "");
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  const open = page.state === "open" && option.state === "open";
  const acceptable = (page.state === "open" || page.state === "locked") && (option.state === "open" || option.state === "locked");
  const inert = preview || !token;
  const totals = price?.money ?? option.proposal.money;
  const schedule = price?.schedule ?? option.schedule;
  const gratuityPpm = gratuity === "" ? null : Math.round(Number(gratuity) * 10_000);

  const groupsOf = useMemo(() => new Map(option.groups.map((g) => [g.lineId, g.groups])), [option]);

  const reprice = (next: Picks, nextGratuity: string) => {
    if (inert || !token) return;
    const ppm = nextGratuity === "" ? null : Math.round(Number(nextGratuity) * 10_000);
    start(async () => {
      const priced = await priceAction(token, { versionId: option.proposal.proposalVersionId, picks: toWrite(next), gratuityPpm: ppm === house ? null : ppm });
      setPrices((all) => ({ ...all, [tab]: priced }));
    });
  };
  const updatePicks = (next: Picks) => {
    setPicksByTab((all) => ({ ...all, [tab]: next }));
    reprice(next, gratuity);
  };
  const updateGratuity = (value: string) => {
    setGratuityByTab((all) => ({ ...all, [tab]: value }));
    reprice(picks, value);
  };

  /** A line's unit price with the client's picks: the frozen price, less the saved picks' changes, plus the new ones. */
  const unitPrice = (lineId: string, frozen: number, saved: { picks: ChoiceOption[] }[]) => {
    const groups = groupsOf.get(lineId);
    if (!groups) return frozen;
    const before = saved.flatMap((c) => c.picks).reduce((sum, p) => sum + p.priceChangeCents, 0);
    const after = groups.flatMap((g) => g.options.filter((o) => (picks.choices[lineId]?.[g.id] ?? []).includes(o.id)))
      .reduce((sum, o) => sum + o.priceChangeCents, 0);
    return Math.max(0, frozen - before + after);
  };

  const accept = () => {
    if (inert || !token) return;
    start(async () => {
      setMessage(null);
      const result = await acceptAction(token, page.bookingVersion, {
        versionId: option.proposal.proposalVersionId,
        name,
        agreed,
        statedVersionNumber: option.proposal.versionNumber,
        picks: open ? toWrite(picks) : null,
        gratuityPpm: gratuityPpm === house ? null : gratuityPpm,
      });
      if (result.kind === "accepted") {
        router.refresh();
        return;
      }
      if (result.kind === "changed") {
        setChanged(true);
        return;
      }
      setMessage({ text: result.message, tone: "bad" });
    });
  };

  const state = stateMessage(page, business, zone);
  const sections = useMemo(() => {
    const map = new Map<string, typeof option.proposal.lines>();
    for (const line of option.proposal.lines) {
      const key = line.section ?? "";
      map.set(key, [...(map.get(key) ?? []), line]);
    }
    return [...map.entries()];
  }, [option]);

  return (
    <div className="@container grid gap-6">
      {changed ? (
        <p role="alert" className="rounded border border-[var(--guest-warn)] px-3 py-2">
          This proposal changed while you were reading it.{" "}
          <a href={token ? `/p/${token}` : "#"} className="font-semibold text-[var(--guest-fg)] underline">Show the current version</a>
        </p>
      ) : null}
      {state ? <p role="status" className="rounded border border-[var(--guest-line)] bg-[var(--guest-card)] px-3 py-2">{state}</p> : null}

      {page.options.length > 1 ? (
        <div role="tablist" aria-label="Options" className="flex flex-wrap gap-2">
          {page.options.map((o, i) => (
            <button key={o.proposal.proposalVersionId} type="button" role="tab" aria-selected={i === tab} onClick={() => setTab(i)}
              className={`rounded border px-3 py-2 text-sm font-semibold ${i === tab ? "border-[var(--tenant-accent)] bg-[var(--guest-card)]" : "border-[var(--guest-line)]"}`}>
              Option {o.label} · {money((prices[i]?.money ?? o.proposal.money)?.totalCents ?? 0)}
              {o.state === "accepted" ? " · accepted" : o.state === "closed" ? " · closed" : ""}
            </button>
          ))}
        </div>
      ) : null}

      <header className="grid gap-1">
        <p className="text-sm text-[var(--guest-muted)]">
          Proposal · version {option.proposal.versionNumber}{option.chosenByClient ? " · with your choices" : ""}
          {page.options.length > 1 ? ` · option ${option.label}` : ""}
        </p>
        <h1 className="text-2xl font-semibold">{page.clientName ? `Proposal for ${page.clientName}` : "Your proposal"}</h1>
        <p>{eventLine(option, zone)}</p>
      </header>

      {option.state === "closed" ? (
        <p role="status" className="rounded border border-[var(--guest-line)] px-3 py-2">This option is closed: another option on this proposal was accepted.</p>
      ) : null}

      {option.proposal.clientNote ? <p className="whitespace-pre-line">{option.proposal.clientNote}</p> : null}
      {option.proposal.dietaryNeeds && option.proposal.dietaryNeeds.length > 0 ? (
        <section className="text-sm">
          <p className="font-semibold">Allergens and dietary needs</p>
          <ul>{option.proposal.dietaryNeeds.map((need, i) => <li key={i}>{need.guests} {need.guests === 1 ? "guest" : "guests"}: {need.need}</li>)}</ul>
        </section>
      ) : null}

      <section className="grid gap-4" aria-label="Menu">
        {sections.map(([section, lines]) => (
          <div key={section || "menu"} className="grid gap-2">
            {section ? <h2 className="border-b border-[var(--guest-line)] pb-1 font-semibold">{section}</h2> : null}
            <ul className="grid gap-3">
              {lines.map((line) => {
                const optional = line.status === "optional";
                const added = picks.optional.includes(line.id);
                const unit = unitPrice(line.id, line.unitPriceCents, line.choices ?? []);
                const groups = groupsOf.get(line.id) ?? [];
                return (
                  <li key={line.id} className="grid gap-1 @md:grid-cols-[1fr_auto] @md:gap-4">
                    <div>
                      {optional ? (
                        <label className="flex items-start gap-2">
                          <input type="checkbox" className="mt-1" checked={added} disabled={!open || inert}
                            onChange={(e) => updatePicks({ ...picks, optional: e.target.checked ? [...picks.optional, line.id] : picks.optional.filter((id) => id !== line.id) })} />
                          <span><span className="font-semibold">{line.name}</span> <span className="text-sm text-[var(--guest-muted)]">optional</span></span>
                        </label>
                      ) : <p className="font-semibold">{line.name}</p>}
                      {line.clientNote ? <p className="text-sm text-[var(--guest-muted)]">{line.clientNote}</p> : null}
                      {groups.length > 0 && open && !inert ? (
                        groups.map((group) => (
                          <GroupPicker key={group.id} group={group} picked={picks.choices[line.id]?.[group.id] ?? []} disabled={!open}
                            onChange={(ids) => updatePicks({ ...picks, choices: { ...picks.choices, [line.id]: { ...(picks.choices[line.id] ?? {}), [group.id]: ids } } })} />
                        ))
                      ) : (
                        (line.choices ?? []).map((choice) => (
                          <p key={choice.groupId} className="text-sm">
                            {choiceText(choice)}
                            {choice.picks.length < choice.min ? <span className="ml-2 text-[var(--guest-warn)]">still to choose</span> : null}
                          </p>
                        ))
                      )}
                    </div>
                    <p className="tabular-nums @md:text-right">
                      {line.quantity} × {money(unit)}
                      {optional && !added ? null : <span className="block text-sm text-[var(--guest-muted)]">{money(line.quantity * unit)}</span>}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      {totals ? (
        <section aria-label="Total" className="grid gap-1 border-t border-[var(--guest-line)] pt-3 tabular-nums">
          <p className="text-sm">
            Subtotal {money(totals.subtotalCents)} · Delivery {money(totals.deliveryFeeCents)} · Tax {money(totals.taxCents)}
          </p>
          <p className="text-xl font-semibold">Total {money(totals.totalCents)} <span className="text-base font-normal">· {money(totals.perGuestCents)} per guest</span></p>
          {paymentsLine(schedule, zone) ? <p className="text-sm">{paymentsLine(schedule, zone)}</p> : null}
          {price?.problem && open ? <p className="text-sm text-[var(--guest-warn)]">{price.problem}</p> : null}
          {pending && !inert ? <p className="text-xs text-[var(--guest-muted)]">Updating the total…</p> : null}
        </section>
      ) : null}

      {option.proposal.terms ? (
        <details className="rounded border border-[var(--guest-line)] px-4 py-3">
          <summary className="cursor-pointer font-semibold">Terms and cancellation policy</summary>
          <p className="mt-3 whitespace-pre-line text-sm">{option.proposal.terms}</p>
        </details>
      ) : null}

      {page.acceptance && option.state === "accepted" ? (
        <Accepted token={token} page={page} zone={zone} cardPayments={cardPayments} inert={inert} />
      ) : acceptable ? (
        <section aria-label="Accept" className="grid gap-3 rounded border border-[var(--guest-line)] bg-[var(--guest-card)] p-4">
          {(option.houseGratuity || schedule.depositCents > 0) ? (
            <label className="grid w-fit gap-1 text-sm">
              Gratuity, % {house ? `(at least ${percent(house)})` : "(optional)"}
              <input type="number" inputMode="decimal" min={house / 10_000} max={50} step={0.5} value={gratuity} disabled={inert || !open}
                onChange={(e) => updateGratuity(e.target.value)} className={`${field} w-28`} />
            </label>
          ) : null}
          <div className="grid gap-3 @md:grid-cols-[minmax(0,18rem)_1fr_auto] @md:items-end">
            <label className="grid gap-1 text-sm">
              Your full name
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" disabled={inert} className={field} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} disabled={inert} />
              I accept version {option.proposal.versionNumber} and its terms
            </label>
            <button type="button" className={primary} onClick={accept} disabled={inert || pending || name.trim().length < 2 || !agreed}>
              {pending ? "Accepting…" : "Accept"}
            </button>
          </div>
          {message ? <p role="alert" className={message.tone === "bad" ? "text-[var(--guest-bad)]" : "text-[var(--guest-ok)]"}>{message.text}</p> : null}
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {page.state !== "accepted" && page.state !== "revoked" ? (
          <button type="button" className={secondary} onClick={() => setAsking((v) => !v)} disabled={inert}>Ask for a change</button>
        ) : null}
        {token && page.state !== "revoked" ? (
          <a className={`${secondary} no-underline`} href={`/p/${token}/pdf?version=${option.proposal.proposalVersionId}`}>Download PDF</a>
        ) : <span className={`${secondary} opacity-50`}>Download PDF</span>}
        {page.expiresAt && (page.state === "open" || page.state === "locked") ? (
          <p className="text-sm text-[var(--guest-muted)]">
            This offer expires {formatDay(localDay(new Date(new Date(page.expiresAt).getTime() - 60_000).toISOString(), zone))}
          </p>
        ) : null}
      </div>
      {asking && token && !inert ? (
        <ChangeForm token={token} versionId={option.proposal.proposalVersionId} name={name || page.clientName || ""} email={page.clientEmail ?? ""} />
      ) : null}
    </div>
  );
}

function ChangeForm({ token, versionId, name: initialName, email: initialEmail }: { token: string; versionId: string; name: string; email: string }) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  if (result?.ok) return <p role="status" className="text-[var(--guest-ok)]">{result.message}</p>;
  return (
    <form className="grid max-w-xl gap-2" onSubmit={(e) => {
      e.preventDefault();
      start(async () => setResult(await changeAction(token, { versionId, name, email, message: text })));
    }}>
      <label className="grid gap-1 text-sm">What would you like to change?
        <textarea required maxLength={2000} rows={4} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Can we add a vegan tray?" className="rounded border border-[var(--guest-line)] bg-[var(--guest-field)] p-3 text-[var(--guest-fg)]" />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Name<input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={field} /></label>
        <label className="grid gap-1 text-sm">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={field} /></label>
      </div>
      <button type="submit" className={primary} disabled={pending}>{pending ? "Sending…" : "Send request"}</button>
      {result && !result.ok ? <p role="alert" className="text-[var(--guest-bad)]">{result.message}</p> : null}
    </form>
  );
}

/** After accepting (6.3, 6.9): who accepted and when, the deposit due on acceptance, and the booking once it is confirmed. */
function Accepted({ token, page, zone, cardPayments, inert }: { token: string | null; page: ProposalPage; zone: string; cardPayments: boolean; inert: boolean }) {
  const router = useRouter();
  const acceptance = page.acceptance!;
  const due = Math.max(0, acceptance.depositCents - acceptance.depositPaidCents);
  const [deposit, setDeposit] = useState<DepositStart | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  const [pending, start] = useTransition();
  const when = `${formatDay(localDay(acceptance.acceptedAt, zone))} at ${formatTime(acceptance.acceptedAt, zone)}`;
  return (
    <section aria-label="Accepted" className="grid gap-3 rounded border border-[var(--guest-ok)] p-4">
      <p className="text-lg font-semibold">Accepted by {acceptance.signerName} on {when}</p>
      {acceptance.chosenByClient ? <p className="text-sm">Your choices are recorded as version {acceptance.acceptedVersionNumber}.</p> : null}
      {acceptance.confirmed ? (
        <p className="text-[var(--guest-ok)]">Your booking is confirmed.</p>
      ) : due > 0 ? (
        <div className="grid gap-2">
          <p>A deposit of {money(due)} is due now to confirm your booking.</p>
          {acceptance.paymentFailed && !deposit ? <p className="text-sm text-[var(--guest-bad)]">Your last payment did not go through. Try again, or another card.</p> : null}
          {deposit && token ? (
            <GuestCard
              checkout={deposit.payment}
              amountCents={deposit.amountCents}
              label="Pay deposit"
              capture={(sessionId) => depositCaptureAction(token, sessionId)}
              onResult={(result) => {
                setMessage({ text: result.message, tone: result.ok ? "ok" : "bad" });
                if (result.ok) router.refresh();
                else setDeposit(null);
              }}
            />
          ) : cardPayments ? (
            <button type="button" className={`${primary} w-fit`} disabled={inert || pending} onClick={() => token && start(async () => {
              const started = await depositStartAction(token);
              if (started.ok) setDeposit(started.deposit);
              else setMessage({ text: started.message, tone: "bad" });
            })}>{pending ? "Starting…" : `Pay the deposit, ${money(due)}`}</button>
          ) : (
            <p className="text-sm">We&apos;ll be in touch about the deposit.</p>
          )}
        </div>
      ) : (
        <p>We&apos;ll confirm your booking shortly.</p>
      )}
      {message ? <p role="status" className={message.tone === "bad" ? "text-[var(--guest-bad)]" : "text-[var(--guest-ok)]"}>{message.text}</p> : null}
    </section>
  );
}
