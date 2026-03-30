import type {
  SlackApiConversation,
  SlackApiMessage,
  SlackApiUser,
  SlackAuthContext,
  SlackConversationRecord,
  SlackMessageRecord,
  SlackUserRecord,
} from "@/lib/slack/types";

function normalizeSlackConversationName(channel: SlackApiConversation): string {
  if (channel.name?.trim()) {
    return channel.name.trim();
  }

  if (channel.is_im) {
    return "direct-message";
  }

  if (channel.is_group) {
    return "group-chat";
  }

  return "slack-channel";
}

function summarizeSlackFiles(message: SlackApiMessage): string | null {
  const names = (message.files ?? [])
    .map((file) => file.name?.trim() || file.url_private?.trim() || "")
    .filter(Boolean);

  if (!names.length) {
    return null;
  }

  return names.length === 1
    ? `[Attachment] ${names[0]}`
    : `[${names.length} Attachments] ${names.join(", ")}`;
}

function summarizeSlackSubtype(message: SlackApiMessage): string | null {
  if (!message.subtype) {
    return null;
  }

  switch (message.subtype) {
    case "channel_join":
      return "[System message] Joined the channel";
    case "channel_leave":
      return "[System message] Left the channel";
    case "bot_message":
      return "[Bot message]";
    default:
      return `[System message] ${message.subtype.replace(/_/g, " ")}`;
  }
}

function normalizeSlackContent(message: SlackApiMessage): string {
  const text = message.text?.trim();

  if (text) {
    return text;
  }

  const fileSummary = summarizeSlackFiles(message);

  if (fileSummary) {
    return fileSummary;
  }

  const subtypeSummary = summarizeSlackSubtype(message);

  if (subtypeSummary) {
    return subtypeSummary;
  }

  return "[No readable text]";
}

export function slackTsToIsoString(ts: string): string {
  const seconds = Number.parseFloat(ts);

  if (!Number.isFinite(seconds)) {
    return new Date().toISOString();
  }

  return new Date(seconds * 1000).toISOString();
}

export function mapSlackAuthContext(payload: SlackAuthContext): SlackAuthContext {
  return {
    teamId: payload.teamId ?? null,
    teamName: payload.teamName.trim() || "Slack workspace",
    userId: payload.userId ?? null,
  };
}

export function mapSlackConversation(
  channel: SlackApiConversation,
  fallbackTeamId: string | null
): SlackConversationRecord {
  return {
    externalChannelId: channel.id,
    teamId: channel.context_team_id ?? fallbackTeamId,
    name: normalizeSlackConversationName(channel),
    purpose: channel.topic?.value?.trim() || channel.purpose?.value?.trim() || "",
    isDirectMessage: Boolean(channel.is_im),
  };
}

export function mapSlackUser(user: SlackApiUser): SlackUserRecord {
  return {
    externalUserId: user.id,
    displayName:
      user.profile?.display_name?.trim() ||
      user.profile?.real_name?.trim() ||
      user.name?.trim() ||
      user.id,
  };
}

export function mapSlackMessage(
  message: SlackApiMessage,
  channelId: string,
  authorDisplayName: string
): SlackMessageRecord {
  return {
    externalMessageId: message.ts,
    externalChannelId: channelId,
    externalAuthorId: message.user ?? message.bot_id ?? null,
    authorDisplayName,
    content: normalizeSlackContent(message),
    timestamp: slackTsToIsoString(message.ts),
    rawPayload: message as unknown as Record<string, unknown>,
  };
}
