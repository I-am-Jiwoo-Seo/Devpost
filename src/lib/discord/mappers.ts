import type {
  DiscordApiChannel,
  DiscordApiGuild,
  DiscordApiMessage,
  DiscordApiUser,
  DiscordChannelRecord,
  DiscordGuildRecord,
  DiscordMessageRecord,
  DiscordUserRecord,
} from "@/lib/discord/types";
import { getDiscordMessagePresentation } from "@/lib/discord/content";

const DISCORD_TEXT_CHANNEL_TYPES = new Set([0, 5]);

function toRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

export function isSupportedDiscordTextChannel(type: number): boolean {
  return DISCORD_TEXT_CHANNEL_TYPES.has(type);
}

export function mapDiscordChannel(payload: DiscordApiChannel): DiscordChannelRecord {
  return {
    externalChannelId: payload.id,
    guildId: payload.guild_id ?? null,
    name: payload.name,
    purpose: payload.topic ?? "",
    type: payload.type,
  };
}

export function mapDiscordGuild(payload: DiscordApiGuild): DiscordGuildRecord {
  return {
    externalGuildId: payload.id,
    name: payload.name,
    iconUrl: payload.icon
      ? `https://cdn.discordapp.com/icons/${payload.id}/${payload.icon}.png`
      : null,
    owner: Boolean(payload.owner),
  };
}

export function mapDiscordUser(payload: DiscordApiUser): DiscordUserRecord {
  return {
    externalUserId: payload.id,
    username: payload.username,
    displayName: payload.global_name?.trim() || payload.username || "Discord user",
  };
}

export function mapDiscordMessage(payload: DiscordApiMessage): DiscordMessageRecord {
  const authorDisplayName =
    payload.author.global_name?.trim() || payload.author.username || "Unknown User";
  const rawPayload = toRecord(payload);
  const presentation = getDiscordMessagePresentation(rawPayload, payload.content);

  return {
    externalMessageId: payload.id,
    externalChannelId: payload.channel_id,
    externalAuthorId: payload.author.id ?? null,
    authorDisplayName,
    content: presentation.content,
    timestamp: payload.timestamp,
    rawPayload,
  };
}
