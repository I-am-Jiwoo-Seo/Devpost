import { getDiscordEnv } from "@/lib/env";
import {
  isSupportedDiscordTextChannel,
  mapDiscordChannel,
  mapDiscordMessage,
} from "@/lib/discord/mappers";
import type {
  DiscordApiChannel,
  DiscordApiMessage,
  DiscordChannelRecord,
  DiscordMessageRecord,
} from "@/lib/discord/types";

const DISCORD_API_BASE_URL = "https://discord.com/api/v10";
const DEFAULT_PAGE_SIZE = 100;
const MAX_RETRY_ATTEMPTS = 5;

export class DiscordApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DiscordApiError";
    this.status = status;
  }
}

function clampLimit(limit: number | undefined): number {
  if (!limit) {
    return DEFAULT_PAGE_SIZE;
  }

  return Math.max(1, Math.min(limit, 100));
}

function getRetryDelayMs(response: Response): number {
  const retryAfterHeader = response.headers.get("retry-after");

  if (!retryAfterHeader) {
    return 1000;
  }

  const retryAfterSeconds = Number(retryAfterHeader);

  if (Number.isFinite(retryAfterSeconds)) {
    return Math.max(0, Math.ceil(retryAfterSeconds * 1000));
  }

  return 1000;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchDiscordJson<T>(path: string, attempt = 0): Promise<T> {
  const { DISCORD_BOT_TOKEN } = getDiscordEnv();
  const response = await fetch(`${DISCORD_API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (response.status === 429 && attempt < MAX_RETRY_ATTEMPTS) {
    const retryDelayMs = getRetryDelayMs(response);
    console.warn(
      `[discord] Rate limited on ${path}. Retrying in ${retryDelayMs}ms (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS}).`
    );
    await sleep(retryDelayMs);
    return fetchDiscordJson<T>(path, attempt + 1);
  }

  if (
    (response.status === 502 || response.status === 503 || response.status === 504) &&
    attempt < MAX_RETRY_ATTEMPTS
  ) {
    const retryDelayMs = 1000 * (attempt + 1);
    console.warn(
      `[discord] Transient Discord error ${response.status} on ${path}. Retrying in ${retryDelayMs}ms (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS}).`
    );
    await sleep(retryDelayMs);
    return fetchDiscordJson<T>(path, attempt + 1);
  }

  if (!response.ok) {
    const body = await response.text();
    throw new DiscordApiError(
      `[discord] Discord API request failed (${response.status}): ${body || response.statusText}`,
      response.status
    );
  }

  return (await response.json()) as T;
}

export async function fetchDiscordChannel(channelId: string): Promise<DiscordChannelRecord> {
  const payload = await fetchDiscordJson<DiscordApiChannel>(`/channels/${channelId}`);
  const channel = mapDiscordChannel(payload);

  if (!isSupportedDiscordTextChannel(channel.type)) {
    throw new DiscordApiError(
      `[discord] Channel ${channelId} is not a supported text channel.`,
      400
    );
  }

  return channel;
}

export async function fetchRecentChannelMessages(
  channelId: string,
  limit?: number
): Promise<DiscordMessageRecord[]> {
  const payload = await fetchDiscordJson<DiscordApiMessage[]>(
    `/channels/${channelId}/messages?limit=${clampLimit(limit)}`
  );

  return payload.map(mapDiscordMessage);
}

export async function fetchChannelMessagePage(
  channelId: string,
  options?: {
    limit?: number;
    beforeMessageId?: string | null;
  }
): Promise<DiscordMessageRecord[]> {
  const searchParams = new URLSearchParams({
    limit: String(clampLimit(options?.limit)),
  });

  if (options?.beforeMessageId) {
    searchParams.set("before", options.beforeMessageId);
  }

  const payload = await fetchDiscordJson<DiscordApiMessage[]>(
    `/channels/${channelId}/messages?${searchParams.toString()}`
  );

  return payload.map(mapDiscordMessage);
}

export async function fetchGuildChannels(guildId: string): Promise<DiscordChannelRecord[]> {
  const payload = await fetchDiscordJson<DiscordApiChannel[]>(`/guilds/${guildId}/channels`);

  return payload
    .map(mapDiscordChannel)
    .filter((channel) => isSupportedDiscordTextChannel(channel.type));
}

// This integration uses a Discord bot token against the REST API.
// If message bodies keep arriving empty, verify the bot can read the target channel
// and that the Message Content privileged intent is enabled for the application.
