import type {
  BoardPermissionPolicy,
  BoardPermissionRuntime,
} from "@/lib/boards/permission-policy";

export type TaskStatus = "waiting_approval" | "executed" | "dismissed";

export type TaskType = "bug" | "task" | "deadline" | "decision" | "idea";

export type Priority = "low" | "medium" | "high" | "critical";

export type SuggestedActionKind =
  | "draft_message"
  | "schedule_meeting"
  | "assign_owner"
  | "generate_checklist";

export type BoardFilter =
  | "all"
  | "active"
  | "waiting_approval"
  | "executed"
  | "dismissed";

export type Sensitivity = "Low" | "Balanced" | "High";

export interface Channel {
  id: string;
  name: string;
  purpose: string;
  linkedMessageCount: number;
  isSelected: boolean;
  externalChannelId?: string;
}

export interface SourceMessage {
  id: string;
  channelId: string;
  userName: string;
  timestamp: string;
  createdAt?: string;
  content: string;
  highlights: string[];
  contentHint?: string;
}

export interface TimelineEvent {
  id: string;
  actorId?: string | null;
  timestamp: string;
  title: string;
  description: string;
  actor: string;
}

export interface SuggestedAction {
  id: string;
  kind: SuggestedActionKind;
  label: string;
  description: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatarFallback: string;
  focus: string;
}

export interface Artifact {
  id: string;
  title: string;
  kind: "meeting_note" | "message_preview" | "checklist";
  content: string;
}

export interface Task {
  id: string;
  boardId: string;
  title: string;
  type: TaskType;
  status: TaskStatus;
  priority: Priority;
  confidence: number;
  assigneeId?: string;
  dueDate?: string;
  latestUpdate: string;
  executionStatus?: string;
  relevantToUser?: boolean;
  relevanceReason?: string;
  ownerName?: string | null;
  ownerType?: "current_user" | "other_person" | "shared" | "unknown";
  requiresUserAction?: boolean;
  aiReasoning: string;
  whyItMatters: string;
  sourceChannelIds: string[];
  sourceMessages: SourceMessage[];
  timeline: TimelineEvent[];
  nextMoves: SuggestedAction[];
  outputs: Artifact[];
}

export interface ContextGoal {
  id: string;
  title: string;
  dueDate: string;
  priority: Priority;
}

export interface ChannelRole {
  channelId: string;
  purpose: string;
}

export interface BoardContext {
  projectOverview: string;
  contextSummary: string | null;
  contextSummaryUpdatedAt: string | null;
  goals: ContextGoal[];
  teamRoles: TeamMember[];
  channelRoles: ChannelRole[];
  permissionPolicy?: BoardPermissionPolicy;
  permissionRuntime?: BoardPermissionRuntime;
  detectionPreferences: Record<TaskType, boolean>;
  aiBehavior: {
    sensitivity: Sensitivity;
    autoGroupRelatedDiscussion: boolean;
    suggestActionsAutomatically: boolean;
  };
}

export interface Board {
  id: string;
  name: string;
  subtitle: string;
  aiSummary: string;
  serverIcon: string;
  category: string;
  lastSyncedAt: string;
  lastMessageAt: string;
  channels: Channel[];
  members: TeamMember[];
  tasks: Task[];
  context: BoardContext;
  recentMessages?: SourceMessage[];
}

export interface BoardStats {
  totalTasks: number;
  waitingApproval: number;
  executed: number;
  dismissed: number;
  waitingForApproval: number;
  aiSuggestionsPending: number;
}



