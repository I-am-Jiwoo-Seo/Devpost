import type { Priority } from "@/lib/contracts/tasks";
import type { BoardPermissionPolicy } from "@/lib/boards/permission-policy";

export type Sensitivity = "Low" | "Balanced" | "High";

export interface WorkspaceContext {
  workspaceId: string;
  projectOverview: string;
  contextSummary: string | null;
  contextSummaryUpdatedAt: string | null;
  sensitivity: Sensitivity;
  autoGroupRelatedDiscussion: boolean;
  suggestActionsAutomatically: boolean;
  permissionPolicy?: BoardPermissionPolicy;
  createdAt: string;
  updatedAt: string;
}

export interface ContextGoal {
  id: string;
  workspaceId: string;
  title: string;
  dueDate: string | null;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelRole {
  id: string;
  workspaceId: string;
  channelId: string;
  purpose: string;
  createdAt: string;
  updatedAt: string;
}
