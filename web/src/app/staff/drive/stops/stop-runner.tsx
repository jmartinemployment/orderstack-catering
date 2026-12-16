"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { CateringDriverStop } from "@/lib/catering-production";

const COLD_MAX = 41;
const HOT_MIN = 135;
const big = "min-h-12 w-full rounded px-4 text-lg font-semibold";
const field = "min-h-12 w-full rounded border border-black/20 px-3 text-lg";
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

type Step = "on_my_way" | "arrived" | "delivered";
type Saved = { onMyWay?: string; arrived?: string; delivered?: string; kept?: Step[] };

function clock(iso: string, zone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(new Date(iso)).replace(" AM", " am").replace(" PM", " pm");
}

/**
 * localStorage is a convenience here: a phone that blocks it still runs the stop, it just forgets the ticks on reload. The server and
 * the first render read nothing, so the page hydrates as the server drew it.
 */
const CHANGED = "geek-cater-stop-storage";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function useStored<T>(key: string, fallback: T): T {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  return useMemo(() => {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
    // fallback is a fresh literal each render; the stored text alone decides the value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked: nothing to keep.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** A photo from the camera, made small enough to send from a basement: at most 1600 px on its long side, as a JPEG. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", 0.8));
  } catch {
    return file;
  }
}

/**
 * One stop on a driver's phone (Sprint 9.6). The load-out list comes first; On my way, Arrived and Delivered unlock in order. Each step
 * is sent with the moment it was tapped. With no signal the service worker keeps it ("Saved on this phone, sending when back online")
 * and sends it on Background Sync, or when the phone says it is online again; nothing retries on a timer.
 */
export function StopRunner({
  date,
  number,
  of,
  stop,
  zone,
  deliverBy,
  times,
}: {
  date: string;
  number: number;
  of: number;
  stop: CateringDriverStop;
  zone: string;
  deliverBy: string;
  times: { onMyWay: string | null; arrived: string | null; delivered: string | null };
}) {
  const router = useRouter();
  const loadKey = `geek-cater.loadout.${stop.id}.${stop.revision}`;
  const stepKey = `geek-cater.stop.${stop.id}`;
  const loaded = useStored<string[]>(loadKey, []);
  const saved = useStored<Saved>(stepKey, {});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cold, setCold] = useState("");
  const [hot, setHot] = useState("");
  const signature = useRef<HTMLCanvasElement>(null);
  const [signed, setSigned] = useState(false);

  const keep = (next: Saved) => write(stepKey, next);

  // The outbox: register the worker, send what it kept when the phone is back online, and refresh when it has sent something.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => setMessage("This phone cannot keep steps offline; keep a signal until each one is sent."));
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; sent?: number; refused?: string[]; waiting?: number; signIn?: boolean } | null;
      if (data?.type !== "drive-outbox") return;
      if (data.signIn) setMessage("Sign in again to send what this phone kept.");
      else if (data.refused?.length) setMessage(`Could not process a kept step: ${data.refused[0]}`);
      else if (data.waiting) setMessage("Saved on this phone, sending when back online.");
      else if (data.sent) setMessage("Sent.");
      if (data.sent) router.refresh();
    };
    const onOnline = () => navigator.serviceWorker.controller?.postMessage("flush");
    navigator.serviceWorker.addEventListener("message", onMessage);
    window.addEventListener("online", onOnline);
    navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller?.postMessage("count")).catch(() => undefined);
    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
      window.removeEventListener("online", onOnline);
    };
  }, [router]);

  const onMyWay = times.onMyWay ?? (saved.onMyWay ? clock(saved.onMyWay, zone) : null);
  const arrived = times.arrived ?? (saved.arrived ? clock(saved.arrived, zone) : null);
  const delivered = times.delivered ?? (saved.delivered ? clock(saved.delivered, zone) : null);
  const released = stop.status === "out_for_delivery" || stop.status === "delivered";
  const loadedAll = stop.lines.every((line) => loaded.includes(line.id)) || !!onMyWay;
  const coldF = cold.trim() ? Number(cold) : null;
  const hotF = hot.trim() ? Number(hot) : null;
  const unsafe = (coldF !== null && coldF > COLD_MAX) || (hotF !== null && hotF < HOT_MIN);

  /** Sends a step; a 202 from the worker means it was kept on the phone. */
  async function send(step: Step, at: string, request: () => Promise<Response>) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await request();
      if (response.status === 202) {
        keep({ ...saved, [step === "on_my_way" ? "onMyWay" : step]: at, kept: [...(saved.kept ?? []), step] });
        setMessage("Saved on this phone, sending when back online.");
      } else if (response.ok) {
        keep({ ...saved, [step === "on_my_way" ? "onMyWay" : step]: at });
        router.refresh();
      } else {
        setMessage((await response.text()).slice(0, 300) || `Not saved (${response.status}).`);
      }
    } catch {
      setMessage("No signal, and this phone could not keep the step. Try again when you have a signal.");
    } finally {
      setBusy(false);
    }
  }

  function step(which: "on_my_way" | "arrived") {
    const at = new Date().toISOString();
    void send(which, at, () => fetch("/api/drive/step", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId: stop.id, step: which, at }) }));
  }

  async function deliver(form: FormData) {
    const at = new Date().toISOString();
    const photo = form.get("photo");
    if (!(photo instanceof File) || photo.size === 0) {
      setMessage("Take a photo of the delivery first.");
      return;
    }
    if (unsafe && !String(form.get("tempNote") ?? "").trim()) {
      setMessage(`Cold food above ${COLD_MAX}°F or hot food below ${HOT_MIN}°F needs a note saying what was done.`);
      return;
    }
    const body = new FormData();
    body.set("jobId", stop.id);
    body.set("at", at);
    for (const name of ["receivedBy", "note", "coldTempF", "hotTempF", "tempNote"]) body.set(name, String(form.get(name) ?? ""));
    body.set("photo", await shrink(photo), "delivery.jpg");
    if (signed && signature.current) {
      const blob = await new Promise<Blob | null>((resolve) => signature.current!.toBlob(resolve, "image/png"));
      if (blob) body.set("signature", blob, "signature.png");
    }
    await send("delivered", at, () => fetch("/api/drive/proof", { method: "POST", body }));
    // Also record structured HACCP delivery logs (covered by /sw.js offline outbox on /api/drive/*).
    const tempNote = String(form.get("tempNote") ?? "").trim() || null;
    if (coldF !== null && !Number.isNaN(coldF)) {
      void fetch("/api/drive/haccp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: stop.id,
          stage: "delivery",
          itemLabel: "Cold items at delivery",
          tempF: coldF,
          targetMaxF: COLD_MAX,
          correctiveAction: coldF > COLD_MAX ? tempNote : null,
          recordedAt: at,
        }),
      }).catch(() => undefined);
    }
    if (hotF !== null && !Number.isNaN(hotF)) {
      void fetch("/api/drive/haccp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: stop.id,
          stage: "delivery",
          itemLabel: "Hot items at delivery",
          tempF: hotF,
          targetMinF: HOT_MIN,
          correctiveAction: hotF < HOT_MIN ? tempNote : null,
          recordedAt: at,
        }),
      }).catch(() => undefined);
    }
  }

  // The signature pad: a finger or a stylus draws on it.
  function draw(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = signature.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * canvas.width;
    const y = ((event.clientY - box.top) / box.height) * canvas.height;
    if (event.type === "pointerdown") {
      canvas.setPointerCapture(event.pointerId);
      context.beginPath();
      context.moveTo(x, y);
      return;
    }
    if (event.buttons === 0) return;
    context.lineWidth = 3;
    context.lineCap = "round";
    context.strokeStyle = "#0B162A";
    context.lineTo(x, y);
    context.stroke();
    setSigned(true);
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <div className="flex items-center justify-between text-base">
        {number > 1 ? <Link href={`/drive/stops?date=${date}&stop=${number - 1}`} className={`font-semibold text-[#0B162A] ${focus}`}>‹ Stop {number - 1}</Link> : <span />}
        <span className="font-semibold">Stop {number} of {of}</span>
        {number < of ? <Link href={`/drive/stops?date=${date}&stop=${number + 1}`} className={`font-semibold text-[#0B162A] ${focus}`}>Stop {number + 1} ›</Link> : <span />}
      </div>
      <section className="grid gap-1 text-lg">
        <p className="font-[var(--font-sora)] text-2xl font-black text-[#0B162A]">{stop.client ?? stop.venue} · deliver by {deliverBy}</p>
        <p>
          {stop.venue}{" "}
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.venue)}`} target="_blank" rel="noreferrer" className={`font-semibold ${focus}`}>Map</a>
        </p>
        {stop.contactName || stop.contactPhone ? (
          <p>
            {stop.contactName ?? "Contact"}{" "}
            {stop.contactPhone ? <a href={`tel:${stop.contactPhone.replace(/[^\d+]/g, "")}`} className={`font-semibold ${focus}`}>Call</a> : null}
          </p>
        ) : null}
        <p>{stop.guestCount} guests · {stop.serviceStyle.replaceAll("_", " ")} · rev {stop.revision}</p>
        {stop.driverNote ? <p className="font-semibold">Setup: {stop.driverNote}</p> : null}
      </section>

      <fieldset className="grid gap-1" disabled={!!onMyWay}>
        <legend className="mb-1 text-base font-bold uppercase tracking-wide text-black/60">Load out</legend>
        {stop.lines.map((line) => {
          const done = loaded.includes(line.id) || !!onMyWay;
          return (
            <label key={line.id} className="flex min-h-12 items-center gap-3 text-lg">
              <input
                type="checkbox"
                className="h-6 w-6"
                checked={done}
                onChange={(event) => {
                  write(loadKey, event.target.checked ? [...loaded, line.id] : loaded.filter((id) => id !== line.id));
                }}
              />
              {line.quantity} × {line.name}
            </label>
          );
        })}
      </fieldset>

      {message ? <p role="status" className="rounded border border-black/15 px-3 py-2 text-base">{message}</p> : null}
      {!released ? <p className="text-base">The kitchen has not released this job to you yet.</p> : null}

      <button type="button" disabled={busy || !released || !loadedAll || !!onMyWay} onClick={() => step("on_my_way")}
        className={`${big} ${focus} ${onMyWay ? "border border-black/15 text-black/60" : "bg-[#0B162A] text-white disabled:opacity-40"}`}>
        {onMyWay ? `On my way · ${onMyWay}` : loadedAll ? "On my way" : "On my way (tick the load-out first)"}
      </button>
      <button type="button" disabled={busy || !onMyWay || !!arrived} onClick={() => step("arrived")}
        className={`${big} ${focus} ${arrived ? "border border-black/15 text-black/60" : "bg-[#0B162A] text-white disabled:opacity-40"}`}>
        {arrived ? `Arrived · ${arrived}` : "Arrived"}
      </button>

      {delivered ? (
        <p className="rounded border border-black/15 px-3 py-3 text-lg font-semibold">
          Delivered · {delivered}{stop.proof ? ` to ${stop.proof.receivedBy}` : ""}
        </p>
      ) : arrived ? (
        <form action={deliver} className="grid gap-3 rounded border border-black/15 p-3">
          <p className="text-lg font-bold">Delivered</p>
          <label className="grid gap-1 text-base">Received by
            <input name="receivedBy" required maxLength={120} autoComplete="off" className={field} />
          </label>
          <label className="grid gap-1 text-base">Photo of the delivery
            <input name="photo" type="file" accept="image/*" capture="environment" required className="text-base" />
          </label>
          <div className="grid gap-1 text-base">
            <span>Signature (optional)</span>
            <canvas ref={signature} width={600} height={200} onPointerDown={draw} onPointerMove={draw}
              className="h-32 w-full touch-none rounded border border-black/20 bg-white" aria-label="Signature pad" />
            <button type="button" className={`w-fit font-semibold ${focus}`} onClick={() => {
              signature.current?.getContext("2d")?.clearRect(0, 0, signature.current.width, signature.current.height);
              setSigned(false);
            }}>Clear signature</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-base">Cold °F
              <input name="coldTempF" inputMode="decimal" value={cold} onChange={(e) => setCold(e.target.value)} className={field} />
            </label>
            <label className="grid gap-1 text-base">Hot °F
              <input name="hotTempF" inputMode="decimal" value={hot} onChange={(e) => setHot(e.target.value)} className={field} />
            </label>
          </div>
          {unsafe ? (
            <label className="grid gap-1 text-base font-semibold text-[#8a2702]">
              Outside the safe range (cold above {COLD_MAX}°F, hot below {HOT_MIN}°F): what was done?
              <input name="tempNote" required maxLength={500} className={field} />
            </label>
          ) : null}
          <label className="grid gap-1 text-base">Note
            <input name="note" maxLength={500} className={field} />
          </label>
          <button type="submit" disabled={busy} className={`${big} bg-[#C83803] text-white disabled:opacity-40 ${focus}`}>Delivered ▸</button>
        </form>
      ) : null}
    </div>
  );
}
