import type { DiscordMessage } from "@/lib/contracts/messages";
import type { WorkspaceChannel } from "@/lib/contracts/workspaces";

const NON_ANALYZABLE_PREFIXES = ["[No readable text]", "[System message]"];

export interface AnalyzeMessageInput {
  id: string;
  authorDisplayName: string;
  channelId: string;
  channelName: string;
  timestamp: string;
  createdAt: string;
  content: string;
}

function isAnalyzableMessageContent(content: string): boolean {
  const trimmed = content.trim();

  if (!trimmed) {
    return false;
  }

  return !NON_ANALYZABLE_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

export function toAnalyzeMessages(
  messages: DiscordMessage[],
  channels: WorkspaceChannel[]
): AnalyzeMessageInput[] {
  const channelNames = new Map(
    channels.map((channel) => [channel.id, channel.name] as const)
  );

  return messages
    .filter((message) => isAnalyzableMessageContent(message.content))
    .map((message) => ({
      id: message.id,
      authorDisplayName: message.authorDisplayName || "Unknown User",
      channelId: message.channelId,
      channelName: channelNames.get(message.channelId) ?? message.channelId,
      timestamp: message.timestamp,
      createdAt: message.createdAt,
      content: message.content.trim(),
    }));
}

export function formatAnalyzeMessagesForPrompt(messages: AnalyzeMessageInput[]): string {
  return messages
    .map(
      (message) =>
        [
          `message_id: ${message.id}`,
          `channel: #${message.channelName} (${message.channelId})`,
          `author: ${message.authorDisplayName}`,
          `created_at: ${message.createdAt}`,
          `message_timestamp: ${message.timestamp}`,
          `content: ${message.content}`,
        ].join("\n")
    )
    .join("\n\n---\n\n");
}
