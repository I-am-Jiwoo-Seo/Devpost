import type { DiscordMessage } from "@/lib/contracts/messages";
import type { WorkspaceChannel } from "@/lib/contracts/workspaces";
import {
  meetingContextMessageSchema,
  type MeetingContextMessage,
} from "@/lib/agents/schemas/meeting-plan";

const NON_CONTEXT_PREFIXES = ["[No readable text]", "[System message]"];

function isAnalyzableContent(content: string): boolean {
  const trimmed = content.trim();

  if (!trimmed) {
    return false;
  }

  return !NON_CONTEXT_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

function getThreadId(rawPayload: Record<string, unknown> | null): string | null {
  if (!rawPayload) {
    return null;
  }

  const threadTs =
    typeof rawPayload.thread_ts === "string"
      ? rawPayload.thread_ts
      : typeof rawPayload.ts === "string"
        ? rawPayload.ts
        : null;

  return threadTs?.trim() || null;
}

export function toMeetingContextMessages(
  messages: DiscordMessage[],
  channels: WorkspaceChannel[]
): MeetingContextMessage[] {
  const channelNames = new Map(
    channels.map((channel) => [channel.id, channel.name] as const)
  );

  return messages
    .filter((message) => isAnalyzableContent(message.content))
    .map((message) =>
      meetingContextMessageSchema.parse({
        id: message.id,
        externalMessageId: message.externalMessageId,
        channelId: message.channelId,
        channelName: channelNames.get(message.channelId) ?? message.channelId,
        authorDisplayName: message.authorDisplayName || "Unknown User",
        slackUserId: message.externalAuthorId,
        content: message.content.trim(),
        timestamp: message.timestamp,
        createdAt: message.createdAt,
        threadId: getThreadId(message.rawPayload),
      })
    );
}

export function formatMeetingContextForPrompt(messages: MeetingContextMessage[]): string {
  return messages
    .map((message) =>
      [
        `message_id: ${message.id}`,
        `channel: #${message.channelName} (${message.channelId})`,
        `author: ${message.authorDisplayName}`,
        `slack_user_id: ${message.slackUserId ?? "unknown"}`,
        `created_at: ${message.createdAt}`,
        `message_timestamp: ${message.timestamp}`,
        `thread_id: ${message.threadId ?? "none"}`,
        `content: ${message.content}`,
      ].join("\n")
    )
    .join("\n\n---\n\n");
}
