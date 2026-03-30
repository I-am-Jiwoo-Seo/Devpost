import type { NextResponse } from "next/server";
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies";

import { refreshDiscordOAuthTokens } from "@/lib/discord/oauth";
import type { DiscordOAuthTokens } from "@/lib/discord/oauth";

const DISCORD_ACCESS_TOKEN_COOKIE = "altermind_discord_access_token";
const DISCORD_REFRESH_TOKEN_COOKIE = "altermind_discord_refresh_token";
const DISCORD_EXPIRES_AT_COOKIE = "altermind_discord_expires_at";
const DISCORD_STATE_COOKIE = "altermind_discord_oauth_state";
const DISCORD_RETURN_TO_COOKIE = "altermind_discord_return_to";
const DISCORD_INSTALL_STATE_COOKIE = "altermind_discord_install_state";
const DISCORD_INSTALL_GUILD_COOKIE = "altermind_discord_install_guild_id";
const DISCORD_INSTALL_RETURN_TO_COOKIE = "altermind_discord_install_return_to";

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function cookieOptions(maxAgeSeconds?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction(),
    path: "/",
    ...(typeof maxAgeSeconds === "number" ? { maxAge: maxAgeSeconds } : {}),
  };
}

export interface DiscordOAuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface DiscordInstallState {
  state: string | null;
  guildId: string | null;
  returnTo: string;
}

export function readDiscordOAuthSession(
  cookieStore: Pick<ReadonlyRequestCookies, "get">
): DiscordOAuthSession | null {
  const accessToken = cookieStore.get(DISCORD_ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(DISCORD_REFRESH_TOKEN_COOKIE)?.value;
  const expiresAt = cookieStore.get(DISCORD_EXPIRES_AT_COOKIE)?.value;

  if (!accessToken || !refreshToken || !expiresAt) {
    return null;
  }

  return {
    accessToken,
    refreshToken,
    expiresAt,
  };
}

export function isDiscordOAuthSessionExpired(expiresAt: string): boolean {
  return Date.now() >= new Date(expiresAt).getTime() - 60_000;
}

export async function resolveDiscordOAuthAccessToken(
  cookieStore: Pick<ReadonlyRequestCookies, "get">
): Promise<{ accessToken: string; refreshedTokens: DiscordOAuthTokens | null } | null> {
  const session = readDiscordOAuthSession(cookieStore);

  if (!session) {
    return null;
  }

  if (!isDiscordOAuthSessionExpired(session.expiresAt)) {
    return {
      accessToken: session.accessToken,
      refreshedTokens: null,
    };
  }

  const refreshedTokens = await refreshDiscordOAuthTokens(session.refreshToken);

  return {
    accessToken: refreshedTokens.accessToken,
    refreshedTokens,
  };
}

export function applyDiscordOAuthSession(
  response: NextResponse,
  session: DiscordOAuthTokens
): void {
  response.cookies.set(
    DISCORD_ACCESS_TOKEN_COOKIE,
    session.accessToken,
    cookieOptions()
  );
  response.cookies.set(
    DISCORD_REFRESH_TOKEN_COOKIE,
    session.refreshToken,
    cookieOptions()
  );
  response.cookies.set(
    DISCORD_EXPIRES_AT_COOKIE,
    session.expiresAt,
    cookieOptions()
  );
}

export function clearDiscordOAuthSession(response: NextResponse): void {
  response.cookies.set(DISCORD_ACCESS_TOKEN_COOKIE, "", cookieOptions(0));
  response.cookies.set(DISCORD_REFRESH_TOKEN_COOKIE, "", cookieOptions(0));
  response.cookies.set(DISCORD_EXPIRES_AT_COOKIE, "", cookieOptions(0));
}

export function setDiscordOAuthState(
  response: NextResponse,
  state: string,
  returnTo: string
): void {
  response.cookies.set(DISCORD_STATE_COOKIE, state, cookieOptions(60 * 10));
  response.cookies.set(DISCORD_RETURN_TO_COOKIE, returnTo, cookieOptions(60 * 10));
}

export function readDiscordOAuthState(
  cookieStore: Pick<ReadonlyRequestCookies, "get">
): { state: string | null; returnTo: string } {
  const state = cookieStore.get(DISCORD_STATE_COOKIE)?.value ?? null;
  const returnTo = cookieStore.get(DISCORD_RETURN_TO_COOKIE)?.value ?? "/boards/new";

  return {
    state,
    returnTo: returnTo.startsWith("/") ? returnTo : "/boards/new",
  };
}

export function clearDiscordOAuthState(response: NextResponse): void {
  response.cookies.set(DISCORD_STATE_COOKIE, "", cookieOptions(0));
  response.cookies.set(DISCORD_RETURN_TO_COOKIE, "", cookieOptions(0));
}

export function setDiscordInstallState(
  response: NextResponse,
  input: {
    state: string;
    guildId: string;
    returnTo: string;
  }
): void {
  response.cookies.set(
    DISCORD_INSTALL_STATE_COOKIE,
    input.state,
    cookieOptions(60 * 10)
  );
  response.cookies.set(
    DISCORD_INSTALL_GUILD_COOKIE,
    input.guildId,
    cookieOptions(60 * 10)
  );
  response.cookies.set(
    DISCORD_INSTALL_RETURN_TO_COOKIE,
    input.returnTo,
    cookieOptions(60 * 10)
  );
}

export function readDiscordInstallState(
  cookieStore: Pick<ReadonlyRequestCookies, "get">
): DiscordInstallState {
  const state = cookieStore.get(DISCORD_INSTALL_STATE_COOKIE)?.value ?? null;
  const guildId = cookieStore.get(DISCORD_INSTALL_GUILD_COOKIE)?.value ?? null;
  const returnTo =
    cookieStore.get(DISCORD_INSTALL_RETURN_TO_COOKIE)?.value ?? "/boards/new";

  return {
    state,
    guildId,
    returnTo: returnTo.startsWith("/") ? returnTo : "/boards/new",
  };
}

export function clearDiscordInstallState(response: NextResponse): void {
  response.cookies.set(DISCORD_INSTALL_STATE_COOKIE, "", cookieOptions(0));
  response.cookies.set(DISCORD_INSTALL_GUILD_COOKIE, "", cookieOptions(0));
  response.cookies.set(DISCORD_INSTALL_RETURN_TO_COOKIE, "", cookieOptions(0));
}
