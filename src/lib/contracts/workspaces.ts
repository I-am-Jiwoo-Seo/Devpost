export type WorkspaceCategory =
  | "hackathon"
  | "university"
  | "coursework"
  | "general";

export interface Workspace {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  aiSummary: string;
  serverIcon: string;
  category: WorkspaceCategory;
  externalDiscordGuildId: string | null;
  lastSyncedAt: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceChannel {
  id: string;
  workspaceId: string;
  externalDiscordChannelId: string | null;
  name: string;
  purpose: string;
  linkedMessageCount: number;
  isSelected: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  externalDiscordUserId: string | null;
  name: string;
  role: string;
  avatarFallback: string;
  focus: string;
  createdAt: string;
  updatedAt: string;
}
