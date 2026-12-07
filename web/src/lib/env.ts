import "server-only";
import { z } from "zod";

/**
 * Checked the first time a request reads a value. A missing value stops that request with every
 * problem named. Values are never printed. Importing this file does not read the environment, so a
 * Vercel build can collect the routes.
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

type Environment = ReturnType<typeof parseEnvironment>;

type OauthConfig = {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  appOrigin: string;
  postLogoutRedirectUri: string;
  scope: string;
  cookieSecure: boolean;
  allowInsecureIssuer: boolean;
  geekApiUrl: string;
};

let environment: Environment | undefined;

function currentEnvironment(): Environment {
  environment ??= parseEnvironment(process.env);
  return environment;
}

function currentOauth(): OauthConfig {
  const current = currentEnvironment();
  const redirectUri = new URL(current.OAUTH_REDIRECT_URI);
  return {
    issuer: current.OAUTH_ISSUER_URL,
    clientId: current.OAUTH_CLIENT_ID,
    clientSecret: current.OAUTH_CLIENT_SECRET,
    redirectUri: current.OAUTH_REDIRECT_URI,
    appOrigin: redirectUri.origin,
    postLogoutRedirectUri: `${redirectUri.origin}/signed-out`,
    scope: "openid profile email offline_access catering.manage",
    cookieSecure: redirectUri.protocol === "https:",
    allowInsecureIssuer: new URL(current.OAUTH_ISSUER_URL).protocol === "http:",
    geekApiUrl: current.GEEK_API_URL,
  };
}

/** Read on first use. Importing this module does not require the Vercel environment. */
export const env: Environment = new Proxy({} as Environment, {
  get(_target, property: string) {
    return currentEnvironment()[property as keyof Environment];
  },
});

/** Read on first use. Importing this module does not require the Vercel environment. */
export const oauthConfig: OauthConfig = new Proxy({} as OauthConfig, {
  get(_target, property: string) {
    return currentOauth()[property as keyof OauthConfig];
  },
});

export type AccountGoConfig = {
  apiUrl: string;
  integrationKey: string;
  actorEmail: string;
  orgSlug: string;
  webUrl: string;
};

const DEFAULT_ACCOUNTGO_ACTOR = "demo@geekatyourspot.com";
const DEFAULT_ACCOUNTGO_SLUG = "ph-financials";
const DEFAULT_ACCOUNTGO_WEB = "https://geek-accounting.geekatyourspot.com";

export function parseAccountGoEnvironment(source: Record<string, string | undefined>): AccountGoConfig | null {
  const apiUrl = source.ACCOUNTGO_API_URL?.trim();
  const integrationKey = source.ACCOUNTGO_INTEGRATION_KEY;
  const actorEmail = source.ACCOUNTGO_ACTOR_EMAIL?.trim();
  const orgSlug = source.ACCOUNTGO_ORG_SLUG?.trim();
  const webUrl = source.ACCOUNTGO_WEB_URL?.trim();
  const any = Boolean(apiUrl || integrationKey || actorEmail || orgSlug || webUrl);
  if (!any) return null;
  if (!apiUrl || !integrationKey) {
    throw new Error(
      "The OrderStack Catering server environment is not valid:\n  ACCOUNTGO_API_URL and ACCOUNTGO_INTEGRATION_KEY must both be set to talk to geek-accounting.",
    );
  }
  const parsedApi = httpsOrDevUrl.safeParse(apiUrl);
  if (!parsedApi.success) {
    throw new Error("The OrderStack Catering server environment is not valid:\n  ACCOUNTGO_API_URL: must be an https address (http is accepted only for localhost and staff.localhost)");
  }
  const parsedWeb = httpsOrDevUrl.safeParse(webUrl && webUrl.length > 0 ? webUrl : DEFAULT_ACCOUNTGO_WEB);
  if (!parsedWeb.success) {
    throw new Error("The OrderStack Catering server environment is not valid:\n  ACCOUNTGO_WEB_URL: must be an https address (http is accepted only for localhost and staff.localhost)");
  }
  if (integrationKey.length < 16) {
    throw new Error("The OrderStack Catering server environment is not valid:\n  ACCOUNTGO_INTEGRATION_KEY: must be at least 16 characters");
  }
  return {
    apiUrl: parsedApi.data.replace(/\/+$/, ""),
    integrationKey,
    actorEmail: (actorEmail && actorEmail.length > 0 ? actorEmail : DEFAULT_ACCOUNTGO_ACTOR).toLowerCase(),
    orgSlug: orgSlug && orgSlug.length > 0 ? orgSlug : DEFAULT_ACCOUNTGO_SLUG,
    webUrl: parsedWeb.data.replace(/\/+$/, ""),
  };
}

let accountGo: AccountGoConfig | null | undefined;

export function accountGoConfig(): AccountGoConfig | null {
  if (accountGo === undefined) accountGo = parseAccountGoEnvironment(process.env);
  return accountGo;
}
