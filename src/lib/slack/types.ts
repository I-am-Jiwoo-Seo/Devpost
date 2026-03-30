export interface SlackApiAuthTestResponse {
  ok: boolean;
  team?: string;
  team_id?: string;
  user_id?: string;
}

export interface SlackApiConversation {
  id: string;
  name?: string;
  is_channel?: boolean;
  is_group?: boolean;
  is_im?: boolean;
  is_private?: boolean;
  user?: string;
  topic?: { value?: string };
  purpose?: { value?: string };
  context_team_id?: string;
}

export interface SlackApiFile {
  id: string;
  name?: string;
  url_private?: string;
}

export interface SlackApiMessage {
  type: string;
  user?: string;
  username?: string;
  bot_id?: string;
  subtype?: string;
  text?: string;
  ts: string;
  files?: SlackApiFile[];
}

export interface SlackApiUserProfile {
  display_name?: string;
  real_name?: string;
}

export interface SlackApiUser {
  id: string;
  name?: string;
  profile?: SlackApiUserProfile;
}

export interface SlackAuthContext {
  teamId: string | null;
  teamName: string;
  userId: string | null;
}

export interface SlackConversationRecord {
  externalChannelId: string;
  teamId: string | null;
  name: string;
  purpose: string;
  isDirectMessage: boolean;
}

export interface SlackUserRecord {
  externalUserId: string;
  displayName: string;
}

export interface SlackMessageRecord {
  externalMessageId: string;
  externalChannelId: string;
  externalAuthorId: string | null;
  authorDisplayName: string;
  content: string;
  timestamp: string;
  rawPayload: Record<string, unknown>;
}
