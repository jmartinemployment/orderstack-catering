"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { HttpTransportType, HubConnectionBuilder, LogLevel, type HubConnection } from "@microsoft/signalr";

interface LiveEvent {
  seq: number;
  name: string;
  channel: string;
  jobId: string | null;
}

/**
 * Keeps a staff screen current without reloading (P1.4). It opens GeekAPI's catering hub directly with a single-use ticket over
 * WebSockets or Server-Sent Events (long polling is never offered, so nothing polls) and re-renders the page from the server when an
 * event for this business arrives. When the connection closes it asks for a fresh ticket and reconnects with the last event it saw,
 * so GeekAPI sends only what was missed, or Resync when it no longer has it.
 */
export function LiveUpdates({ businessId = null }: { businessId?: string | null }) {
  const router = useRouter();
  const lastSeq = useRef(0);

  useEffect(() => {
    // Switching portals resets sequence tracking and forces a fresh hub ticket for the new business.
    lastSeq.current = 0;
    if (!businessId) return;
    let connection: HubConnection | null = null;
    let stopped = false;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const refresh = () => router.refresh();

    async function connect() {
      if (stopped) return;
      try {
        const response = await fetch("/api/live/ticket", { method: "POST", cache: "no-store" });
        if (response.status === 401 || response.status === 403) return;
        if (!response.ok) throw new Error(`ticket ${response.status}`);
        const { ticket, hubUrl } = (await response.json()) as { ticket: string; hubUrl: string };
        const url = `${hubUrl}?ticket=${encodeURIComponent(ticket)}&lastSeq=${lastSeq.current}`;
        connection = new HubConnectionBuilder()
          .withUrl(url, { transport: HttpTransportType.WebSockets | HttpTransportType.ServerSentEvents })
          .configureLogging(LogLevel.Warning)
          .build();
        connection.on("CateringEvent", (event: LiveEvent) => {
          lastSeq.current = Math.max(lastSeq.current, event.seq);
          refresh();
        });
        connection.on("Resync", refresh);
        connection.onclose(() => {
          if (!stopped) scheduleReconnect();
        });
        await connection.start();
        attempt = 0;
      } catch {
        scheduleReconnect();
      }
    }

    // Reconnecting after a dropped connection, not polling: one attempt per close, spaced out while unreachable.
    function scheduleReconnect() {
      if (stopped) return;
      attempt += 1;
      retry = setTimeout(connect, Math.min(30_000, 1_000 * 2 ** Math.min(attempt, 5)));
    }

    void connect();
    return () => {
      stopped = true;
      if (retry) clearTimeout(retry);
      void connection?.stop();
    };
  }, [router, businessId]);

  return null;
}
