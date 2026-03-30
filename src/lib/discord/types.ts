export interface DiscordApiChannel {
  id: string;
  guild_id?: string;
  name: string;
  topic?: string | null;
  type: number;
}

export interface DiscordApiGuild {
  id: string;
  name: string;
  icon?: string | null;
  owner?: boolean;
}

export interface DiscordApiUser {
  id: string;
  username: string;
  global_name?: string | null;
}

export interface DiscordUserRecord {
  externalUserId: string;
  username: string;
  displayName: string;
}

export interface DiscordApiAttachment {
  id: string;
  filename?: string | null;
  content_type?: string | null;
  url?: string | null;
  proxy_url?: string | null;
}

export interface DiscordApiEmbed {
  title?: string | null;
  description?: string | null;
  url?: string | null;
  type?: string | null;
  provider?: {
    name?: string | null;
  } | null;
}

export interface DiscordApiStickerItem {
  id: string;
  name?: string | null;
  format_type?: number;
}

export interface DiscordApiMessage {
  id: string;
  channel_id: string;
  content: string;
  timestamp: string;
  type?: number;
  author: DiscordApiUser;
  attachments?: DiscordApiAttachment[];
  embeds?: DiscordApiEmbed[];
  sticker_items?: DiscordApiStickerItem[];
}

export interface DiscordChannelRecord {
  externalChannelId: string;
  guildId: string | null;
  name: string;
  purpose: string;
  type: number;
}

export interface DiscordGuildRecord {
  externalGuildId: string;
  name: string;
  iconUrl: string | null;
  owner: boolean;
}

export interface DiscordMessageRecord {
  externalMessageId: string;
  externalChannelId: string;
  externalAuthorId: string | null;
  authorDisplayName: string;
  content: string;
  timestamp: string;
  rawPayload: Record<string, unknown>;
}
