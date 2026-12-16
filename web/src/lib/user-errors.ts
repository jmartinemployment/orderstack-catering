/**
 * Translates backend HTTP failures into plain-English, actionable UI messages.
 * Never exposes internal service names ("GeekAPI", "GeekOAuth", "Supabase") or raw status codes to users.
 */
export function friendlyError(status: number | undefined, context: string, fallbackDetail?: string | null): string {
  const safeDetail = sanitizeDetail(fallbackDetail);
  if (status === 401) return "Your session ended. Sign in again to continue.";
  if (status === 403) return `You do not have permission to ${context}.`;
  if (status === 404) return `We could not find what you requested while trying to ${context}.`;
  if (status === 409) return safeDetail ?? "Someone else updated this record while you were viewing it. Reload and try again.";
  if (status === 400 || status === 412 || status === 422) {
    return safeDetail ?? `Check the entered values and try again to ${context}.`;
  }
  return `We could not ${context} right now. Try again in a moment.`;
}

function sanitizeDetail(detail: string | null | undefined): string | null {
  if (!detail) return null;
  const trimmed = detail.trim();
  if (!trimmed || trimmed.length > 220) return null;
  if (/geekapi|geekoauth|geekrepository|supabase|postgres|npgsql|stack\s*trace|exception/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}
