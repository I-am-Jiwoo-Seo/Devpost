import { getTokens, getUser } from "@civic/auth/nextjs";
import { BundledJWKSCache, verify } from "@civic/auth-verify";

import { getCivicAuthEnv, getOptionalCivicAuthEnv } from "@/lib/env";

const jwksCache = new BundledJWKSCache();

export interface CivicWorkflowUser {
  id: string;
  displayName: string;
  aliases: string[];
  email: string | null;
}

function unique(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value))
    )
  );
}

function toDisplayName(input: {
  name?: string | null;
  given_name?: string | null;
  email?: string | null;
  sub?: string | null;
}) {
  return (
    input.name?.trim() ||
    input.given_name?.trim() ||
    input.email?.split("@")[0]?.trim() ||
    input.sub?.trim() ||
    "Civic user"
  );
}

function readJwtDebugClaims(token: string): Record<string, unknown> | null {
  const [, payload] = token.split(".");

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

export async function getOptionalCivicWorkflowUser(): Promise<CivicWorkflowUser | null> {
  const civic = getOptionalCivicAuthEnv();

  if (!civic) {
    return null;
  }

  const tokens = await getTokens();

  if (!tokens?.idToken) {
    return null;
  }

  try {
    await verify(tokens.idToken, {
      aud: civic.CIVIC_AUTH_CLIENT_ID,
      jwksCache,
    });
  } catch (error) {
    const debugClaims = readJwtDebugClaims(tokens.idToken);
    console.warn("[auth] Civic token verification failed", {
      error,
      expectedClientId: civic.CIVIC_AUTH_CLIENT_ID,
      tokenAudience: debugClaims?.aud ?? null,
      tokenIssuer: debugClaims?.iss ?? null,
      tokenSubject: debugClaims?.sub ?? null,
    });
    return null;
  }

  const user = await getUser();

  if (!user?.id) {
    return null;
  }

  const displayName = toDisplayName({
    name: user.name,
    given_name: user.given_name,
    email: user.email,
    sub: user.id,
  });
  const emailAlias = user.email ? user.email.split("@")[0] : null;

  return {
    id: user.id,
    displayName,
    aliases: unique([
      displayName,
      user.name,
      user.given_name,
      user.family_name,
      user.email,
      emailAlias,
    ]),
    email: user.email ?? null,
  };
}

export async function requireCivicWorkflowUser(): Promise<CivicWorkflowUser> {
  getCivicAuthEnv();

  try {
    const user = await getOptionalCivicWorkflowUser();

    if (!user) {
      throw new Error("[auth] Sign in with Civic again before performing this action.");
    }

    return user;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("[auth]")) {
      throw error;
    }

    console.error("[auth] Civic authentication verification failed", error);
    throw new Error("[auth] Sign in with Civic again before performing this action.");
  }
}
