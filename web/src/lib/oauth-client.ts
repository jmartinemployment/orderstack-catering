import "server-only";
import * as client from "openid-client";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { isDemoAccount } from "@/lib/demo-account";
import { oauthConfig } from "@/lib/env";
import type { Session, Transaction } from "@/lib/session";

/**
 * GeekOAuth (OpenIddict): discovery, Authorization Code with PKCE (S256), the code exchange, ID token
 * verification, refresh, and RP-initiated logout. The client secret never leaves this server.
 */

export interface AuthorizationStart {
  redirectTo: URL;
  transaction: Transaction;
}

let discovered: Promise<client.Configuration> | undefined;

export function oidcConfiguration(): Promise<client.Configuration> {
  if (!discovered) {
    discovered = client
      .discovery(
        new URL(oauthConfig.issuer),
        oauthConfig.clientId,
        oauthConfig.clientSecret,
        undefined,
        oauthConfig.allowInsecureIssuer ? { execute: [client.allowInsecureRequests] } : undefined,
      )
      .catch((err: unknown) => {
        discovered = undefined;
        throw err;
      });
  }
  return discovered;
}

export async function startAuthorization(returnTo: string, flow: Transaction["flow"] = "login"): Promise<AuthorizationStart> {
  const config = await oidcConfiguration();
  const codeVerifier = client.randomPKCECodeVerifier();
  const parameters: Record<string, string> = {
    redirect_uri: oauthConfig.redirectUri,
    scope: oauthConfig.scope,
    code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
    code_challenge_method: "S256",
    state: client.randomState(),
    nonce: client.randomNonce(),
    prompt: "login",
  };
  return {
    redirectTo: client.buildAuthorizationUrl(config, parameters),
    transaction: {
      codeVerifier,
      state: parameters.state,
      nonce: parameters.nonce,
      flow,
      returnTo,
    },
  };
}

const jwksByUri = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

async function verifyIdToken(
  config: client.Configuration,
  idToken: string,
  expectedNonce: string | undefined,
): Promise<Session["user"]> {
  const metadata = config.serverMetadata();
  if (!metadata.jwks_uri) throw new Error("GeekOAuth's discovery document names no jwks_uri, so the ID token cannot be verified.");
  let jwks = jwksByUri.get(metadata.jwks_uri);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(metadata.jwks_uri));
    jwksByUri.set(metadata.jwks_uri, jwks);
  }
  const advertised = (metadata.id_token_signing_alg_values_supported ?? []).filter(
    (alg) => alg !== "none" && !alg.startsWith("HS"),
  );
  const { payload } = await jwtVerify(idToken, jwks, {
    issuer: metadata.issuer,
    audience: oauthConfig.clientId,
    algorithms: advertised.length > 0 ? advertised : ["RS256"],
    clockTolerance: 30,
    requiredClaims: ["sub", "exp", "iat"],
  });
  if (expectedNonce !== undefined && payload.nonce !== expectedNonce) {
    throw new Error("The ID token's nonce does not match the sign-in this browser started.");
  }
  const role = payload.role;
  return {
    sub: String(payload.sub),
    name: typeof payload.name === "string" ? payload.name : undefined,
    email: typeof payload.email === "string" ? payload.email : undefined,
    roles: Array.isArray(role) ? role.map(String) : typeof role === "string" ? [role] : [],
  };
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export async function completeAuthorization(callbackUrl: URL, transaction: Transaction): Promise<Session> {
  const config = await oidcConfiguration();
  const tokens = await client.authorizationCodeGrant(config, callbackUrl, {
    pkceCodeVerifier: transaction.codeVerifier,
    expectedState: transaction.state,
    expectedNonce: transaction.nonce,
    idTokenExpected: true,
  });
  if (!tokens.id_token) throw new Error("GeekOAuth answered the code exchange with no ID token.");
  if (!tokens.refresh_token) {
    throw new Error("GeekOAuth issued no refresh token. The client needs the offline_access scope.");
  }
  if (typeof tokens.expires_in !== "number") throw new Error("GeekOAuth's token answer carries no expires_in.");
  const user = await verifyIdToken(config, tokens.id_token, transaction.nonce);
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    idToken: tokens.id_token,
    accessTokenExpiresAt: nowSeconds() + tokens.expires_in,
    user,
    demo: isDemoAccount(user),
  };
}

export async function refreshSession(session: Session): Promise<Session> {
  const config = await oidcConfiguration();
  const tokens = await client.refreshTokenGrant(config, session.refreshToken);
  if (typeof tokens.expires_in !== "number") throw new Error("GeekOAuth's refresh answer carries no expires_in.");
  const idToken = tokens.id_token ?? session.idToken;
  const user = tokens.id_token ? await verifyIdToken(config, tokens.id_token, undefined) : session.user;
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? session.refreshToken,
    idToken,
    accessTokenExpiresAt: nowSeconds() + tokens.expires_in,
    user,
    demo: isDemoAccount(user),
  };
}

export function isSessionEnded(err: unknown): boolean {
  return err instanceof client.ResponseBodyError && (err.error === "invalid_grant" || err.error === "invalid_token");
}

export async function endSessionUrl(idToken: string): Promise<URL> {
  const config = await oidcConfiguration();
  return client.buildEndSessionUrl(config, {
    id_token_hint: idToken,
    post_logout_redirect_uri: oauthConfig.postLogoutRedirectUri,
    client_id: oauthConfig.clientId,
  });
}
