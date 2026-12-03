export const DEFAULT_RETURN_TO = "/dashboard";

/** A single-slash path inside this app. Anything else becomes the staff home. */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value || value.length > 2048) return DEFAULT_RETURN_TO;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return DEFAULT_RETURN_TO;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return DEFAULT_RETURN_TO;
  }
  if (value === "/api/auth" || value.startsWith("/api/auth/") || value === "/signed-out") return DEFAULT_RETURN_TO;
  if (value === "/staff" || value.startsWith("/staff/")) return DEFAULT_RETURN_TO;
  return value;
}
