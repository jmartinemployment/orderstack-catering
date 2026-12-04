import "server-only";
import { isSessionEnded, refreshSession } from "@/lib/oauth-client";
import type { Session } from "@/lib/session";

export class SessionRenewalError extends Error {
  constructor(detail: string) {
    super(`Could not renew the sign-in with GeekOAuth: ${detail}`);
    this.name = "SessionRenewalError";
  }
}

export type Renewal = { kind: "current"; session: Session } | { kind: "renewed"; session: Session } | { kind: "ended" };

export const DEFAULT_MIN_VALIDITY_SECONDS = 60;

const inflight = new Map<string, Promise<Session>>();

export async function renewSession(session: Session, minValiditySeconds: number): Promise<Renewal> {
  if (session.demo) return { kind: "current", session };
  const remaining = session.accessTokenExpiresAt - Math.floor(Date.now() / 1000);
  if (remaining >= minValiditySeconds) return { kind: "current", session };

  let pending = inflight.get(session.refreshToken);
  if (!pending) {
    pending = refreshSession(session).finally(() => inflight.delete(session.refreshToken));
    inflight.set(session.refreshToken, pending);
  }
  try {
    return { kind: "renewed", session: await pending };
  } catch (err) {
    if (isSessionEnded(err)) return { kind: "ended" };
    throw new SessionRenewalError(err instanceof Error ? err.message || err.name : String(err));
  }
}
