import { getDiscordOAuthEnv } from "@/lib/env";
import { mapDiscordGuild, mapDiscordUser } from "@/lib/discord/mappers";
import type {
  DiscordApiGuild,
  DiscordApiUser,
  DiscordGuildRecord,
  DiscordUserRecord,
} from "@/lib/discord/types";

const DISCORD_API_BASE_URL = "https://discord.com/api/v10";
const DISCORD_OAUTH_BASE_URL = "https://discord.com/oauth2";
const DISCORD_OAUTH_SCOPES = ["identify", "guilds"];
const DISCORD_INSTALL_SCOPES = ["bot", "applications.commands"];
const DISCORD_INSTALL_PERMISSIONS = "66560";

interface DiscordTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

export interface DiscordOAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export function buildDiscordOAuthAuthorizeUrl(state: string): string {
  const { DISCORD_CLIENT_ID, DISCORD_REDIRECT_URI } = getDiscordOAuthEnv();
  const searchParams = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    response_type: "code",
    redirect_uri: DISCORD_REDIRECT_URI,
    scope: DISCORD_OAUTH_SCOPES.join(" "),
    prompt: "consent",
    state,
  });

  return `${DISCORD_OAUTH_BASE_URL}/authorize?${searchParams.toString()}`;
}

export function buildDiscordGuildInstallUrl(input: {
  state: string;
  guildId: string;
}): string {
  const { DISCORD_CLIENT_ID, DISCORD_REDIRECT_URI } = getDiscordOAuthEnv();
  const searchParams = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    response_type: "code",
    redirect_uri: DISCORD_REDIRECT_URI,
    scope: DISCORD_INSTALL_SCOPES.join(" "),
    permissions: DISCORD_INSTALL_PERMISSIONS,
    guild_id: input.guildId,
    disable_guild_select: "true",
    state: input.state,
  });

  return `${DISCORD_OAUTH_BASE_URL}/authorize?${searchParams.toString()}`;
}

function toDiscordTokens(payload: DiscordTokenResponse): DiscordOAuthTokens {
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt: new Date(Date.now() + payload.expires_in * 1000).toISOString(),
  };
}

async function requestDiscordToken(
  params: URLSearchParams
): Promise<DiscordOAuthTokens> {
  const { DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET } = getDiscordOAuthEnv();
  const basicAuth = Buffer.from(
    `${DISCORD_CLIENT_ID}:${DISCORD_CLIENT_SECRET}`
  ).toString("base64");
  const response = await fetch(`${DISCORD_API_BASE_URL}/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      Authorization: `Basic ${basicAuth}`,
    },
    body: params,
    cache: "no-store",
  });

  const rawBody = await response.text();

  if (!response.ok) {
    throw new Error(
      `[discord-oauth] Discord token request failed (${response.status}) [${response.headers.get("content-type") ?? "unknown"}]: ${rawBody || response.statusText}`
    );
  }

  try {
    return toDiscordTokens(JSON.parse(rawBody) as DiscordTokenResponse);
  } catch {
    throw new Error(
      `[discord-oauth] Discord token request returned non-JSON content (${response.status}) [${response.headers.get("content-type") ?? "unknown"}]: ${rawBody.slice(0, 240)}`
    );
  }
}

export async function exchangeDiscordOAuthCode(
  code: string
): Promise<DiscordOAuthTokens> {
  const { DISCORD_REDIRECT_URI } = getDiscordOAuthEnv();

  return requestDiscordToken(
    new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: DISCORD_REDIRECT_URI,
    })
  );
}

export async function refreshDiscordOAuthTokens(
  refreshToken: string
): Promise<DiscordOAuthTokens> {
  return requestDiscordToken(
    new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    })
  );
}

async function fetchDiscordUserJson<T>(
  accessToken: string,
  path: string
): Promise<T> {
  const response = await fetch(`${DISCORD_API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `[discord-oauth] Discord user request failed (${response.status}): ${body || response.statusText}`
    );
  }

  return (await response.json()) as T;
}

export async function listDiscordUserGuilds(
  accessToken: string
): Promise<DiscordGuildRecord[]> {
  const payload = await fetchDiscordUserJson<DiscordApiGuild[]>(
    accessToken,
    "/users/@me/guilds"
  );

  return payload.map(mapDiscordGuild).sort((left, right) => left.name.localeCompare(right.name));
}

export async function getDiscordCurrentUser(
  accessToken: string
): Promise<DiscordUserRecord> {
  const payload = await fetchDiscordUserJson<DiscordApiUser>(
    accessToken,
    "/users/@me"
  );

  return mapDiscordUser(payload);
}
