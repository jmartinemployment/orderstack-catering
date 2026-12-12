"use client";

import { useState } from "react";
import { saveDepositRules } from "@/app/staff/settings/actions";
import type { DepositRule } from "@/lib/catering-api";

const field = "h-10 rounded border border-black/10 px-2";

/**
 * Settings › Deposits (Sprint 4.3), per location: for a channel and a service style (or any), a deposit percent due at confirmation
 * and the balance a number of days before deliver-by. The most specific rule wins. With no rule, the whole total is due at deliver-by.
 */
export function DepositRules({ locationId, version, rules, styles }: {
  locationId: string;
  version: number;
  rules: DepositRule[];
  styles: readonly (readonly [string, string])[];
}) {
  const [rows, setRows] = useState(() => rules.map((rule, key) => ({ key, ...rule })));
  const [next, setNext] = useState(rows.length);
  const change = (key: number, patch: Partial<DepositRule>) => setRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  return (
    <form action={saveDepositRules} className="grid gap-3">
      <input type="hidden" name="id" value={locationId} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="rules" value={JSON.stringify(rows.map((row) => ({ channel: row.channel, serviceStyle: row.serviceStyle, depositPpm: row.depositPpm, balanceDaysBefore: row.balanceDaysBefore })))} />
      {rows.length === 0 ? <p className="text-sm">No deposit rule: the whole total is due at deliver-by.</p> : null}
      {rows.map((row) => (
        <div key={row.key} className="grid gap-2 text-sm sm:grid-cols-[1fr_1fr_7rem_7rem_auto] sm:items-end">
          <label className="grid gap-1">
            Channel
            <select value={row.channel ?? ""} onChange={(e) => change(row.key, { channel: (e.target.value || null) as DepositRule["channel"] })} className={field}>
              <option value="">Any channel</option>
              <option value="phone">Phone</option>
              <option value="storefront">Storefront</option>
              <option value="proposal">Proposal</option>
            </select>
          </label>
          <label className="grid gap-1">
            Service
            <select value={row.serviceStyle ?? ""} onChange={(e) => change(row.key, { serviceStyle: e.target.value || null })} className={field}>
              <option value="">Any service</option>
              {styles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1">
            Deposit %
            <input type="number" min={0} max={100} step="0.01" value={row.depositPpm / 10_000}
              onChange={(e) => change(row.key, { depositPpm: Math.round(Math.min(100, Math.max(0, Number(e.target.value) || 0)) * 10_000) })} className={field} />
          </label>
          <label className="grid gap-1">
            Balance, days before
            <input type="number" min={0} max={365} value={row.balanceDaysBefore}
              onChange={(e) => change(row.key, { balanceDaysBefore: Math.min(365, Math.max(0, Math.round(Number(e.target.value) || 0))) })} className={field} />
          </label>
          <button type="button" onClick={() => setRows(rows.filter((r) => r.key !== row.key))} className="h-10 font-semibold">Remove</button>
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            setRows([...rows, { key: next, channel: null, serviceStyle: null, depositPpm: 250_000, balanceDaysBefore: 3 }]);
            setNext(next + 1);
          }}
          className="text-sm font-semibold"
        >
          + Add rule
        </button>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Save deposit rules</button>
      </div>
    </form>
  );
}
