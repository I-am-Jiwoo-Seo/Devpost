export interface DiscordMessage {
  id: string;
  workspaceId: string;
  channelId: string;
  externalMessageId: string | null;
  externalAuthorId: string | null;
  authorDisplayName: string;
  content: string;
  timestamp: string;
  rawPayload: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}
