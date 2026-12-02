import "server-only";
import { z } from "zod";

/**
 * Checked when a server module first imports this file. A missing value stops that process with every
 * problem named. Values are never printed.
 */

function isHttpDevHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "staff.localhost";
}

const httpsOrDevUrl = z.url().refine(
  (value) => {
    const url = new URL(value);
    return url.protocol === "https:" || (url.protocol === "http:" && isHttpDevHost(url.hostname));
  },
  { message: "must be an https address (http is accepted only for localhost and staff.localhost)" },
);

const schema = z.object({
  OAUTH_ISSUER_URL: httpsOrDevUrl.transform((value) => value.replace(/\/+$/, "")),
  OAUTH_CLIENT_ID: z.string().trim().min(1, "must not be empty"),
  OAUTH_CLIENT_SECRET: z.string().min(16, "must be at least 16 characters"),
  OAUTH_REDIRECT_URI: httpsOrDevUrl.refine(
    (value) => new URL(value).pathname === "/api/auth/callback" && !value.includes("?"),
    { message: "must end with /api/auth/callback and carry no query" },
  ),
  SESSION_SECRET: z.string().min(32, "must be at least 32 characters"),
  GEEK_API_URL: httpsOrDevUrl.transform((value) => value.replace(/\/+$/, "")),
});

export function parseEnvironment(source: Record<string, string | undefined>) {
  const result = schema.safeParse({
    OAUTH_ISSUER_URL: source.OAUTH_ISSUER_URL,
    OAUTH_CLIENT_ID: source.OAUTH_CLIENT_ID,
    OAUTH_CLIENT_SECRET: source.OAUTH_CLIENT_SECRET,
    OAUTH_REDIRECT_URI: source.OAUTH_REDIRECT_URI,
    SESSION_SECRET: source.SESSION_SECRET,
    GEEK_API_URL: source.GEEK_API_URL,
  });
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join(".") || "(environment)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`The OrderStack Catering server environment is not valid:\n${problems}`);
  }
  return result.data;
}

export const env = parseEnvironment(process.env);

const redirectUri = new URL(env.OAUTH_REDIRECT_URI);

export const oauthConfig = {
  issuer: env.OAUTH_ISSUER_URL,
  clientId: env.OAUTH_CLIENT_ID,
  clientSecret: env.OAUTH_CLIENT_SECRET,
  redirectUri: env.OAUTH_REDIRECT_URI,
  appOrigin: redirectUri.origin,
  postLogoutRedirectUri: `${redirectUri.origin}/signed-out`,
  scope: "openid profile email offline_access catering.manage",
  cookieSecure: redirectUri.protocol === "https:",
  allowInsecureIssuer: new URL(env.OAUTH_ISSUER_URL).protocol === "http:",
  geekApiUrl: env.GEEK_API_URL,
} as const;
