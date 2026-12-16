"use client";

import { useState } from "react";
import { Thermometer } from "lucide-react";
import { HACCP_COLD_MAX_F, HACCP_HOT_MIN_F, isHaccpTempSafe, type HaccpStage } from "@/lib/haccp-rules";
import { Badge } from "@/components/ui/badge";

export function HaccpCheckForm({
  jobId,
  defaultStage = "kitchen_hold",
}: {
  jobId: string;
  defaultStage?: HaccpStage;
}) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<HaccpStage>(defaultStage);
  const [itemLabel, setItemLabel] = useState("Hot holding / main entree");
  const [temp, setTemp] = useState("");
  const [mode, setMode] = useState<"hot" | "cold">("hot");
  const [correctiveAction, setCorrectiveAction] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const parsed = temp.trim() ? Number(temp) : null;
  const minF = mode === "hot" ? HACCP_HOT_MIN_F : null;
  const maxF = mode === "cold" ? HACCP_COLD_MAX_F : null;
  const unsafe = parsed !== null && !Number.isNaN(parsed) && !isHaccpTempSafe(parsed, minF, maxF);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (parsed === null || Number.isNaN(parsed)) {
      setStatus({ ok: false, text: "Enter a temperature in °F." });
      return;
    }
    if (unsafe && !correctiveAction.trim()) {
      setStatus({ ok: false, text: "Out-of-range temperature requires a corrective action." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/drive/haccp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          stage,
          itemLabel,
          tempF: parsed,
          targetMinF: minF,
          targetMaxF: maxF,
          correctiveAction: correctiveAction.trim() || null,
          recordedAt: new Date().toISOString(),
        }),
      });
      if (res.status === 202) {
        setStatus({ ok: true, text: `Saved offline (${parsed}°F). Will sync automatically when online.` });
        setTemp("");
        setCorrectiveAction("");
      } else if (res.ok) {
        setStatus({
          ok: !unsafe,
          text: unsafe
            ? `Logged ${parsed}°F (danger zone) with corrective action.`
            : `Logged ${parsed}°F (safe).`,
        });
        setTemp("");
        setCorrectiveAction("");
      } else {
        setStatus({ ok: false, text: (await res.text()).slice(0, 200) || "Could not log temperature." });
      }
    } catch {
      setStatus({ ok: false, text: "Network unavailable. Try again when connected." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded border border-[var(--line)] bg-[var(--surface-alt)]/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] hover:underline"
        >
          <Thermometer className="h-4 w-4 text-[#C83803]" aria-hidden />
          {open ? "Hide HACCP temp log" : "Log HACCP temperature"}
        </button>
        {status ? (
          <Badge tone={status.ok ? "success" : "danger"}>{status.text}</Badge>
        ) : null}
      </div>

      {open ? (
        <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs">
            Stage
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as HaccpStage)}
              className="h-9 rounded border border-[var(--line)] px-2 text-sm"
            >
              <option value="kitchen_hold">Kitchen hold</option>
              <option value="dispatch">Dispatch / load-out</option>
              <option value="delivery">Delivery handoff</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs">
            Holding type
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "hot" | "cold")}
              className="h-9 rounded border border-[var(--line)] px-2 text-sm"
            >
              <option value="hot">Hot (&ge; {HACCP_HOT_MIN_F}°F)</option>
              <option value="cold">Cold (&le; {HACCP_COLD_MAX_F}°F)</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs">
            Item / pan
            <input
              value={itemLabel}
              onChange={(e) => setItemLabel(e.target.value)}
              maxLength={160}
              required
              className="h-9 rounded border border-[var(--line)] px-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs">
            Reading (°F)
            <input
              inputMode="decimal"
              value={temp}
              onChange={(e) => setTemp(e.target.value)}
              placeholder={mode === "hot" ? "155.0" : "38.0"}
              required
              className="h-9 rounded border border-[var(--line)] px-2 text-sm"
            />
          </label>
          {unsafe ? (
            <label className="grid gap-1 text-xs font-semibold text-[#ff9473] sm:col-span-2">
              Danger zone detected — corrective action required
              <input
                value={correctiveAction}
                onChange={(e) => setCorrectiveAction(e.target.value)}
                required
                maxLength={500}
                placeholder="e.g., Reheated to 165°F before packing"
                className="h-9 rounded border border-[#C83803] px-2 text-sm font-normal text-[var(--ink)]"
              />
            </label>
          ) : null}
          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? "Logging…" : "Record temperature"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
