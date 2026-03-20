export type TaskStatus =
  | "detected"
  | "waiting_for_approval"
  | "ready"
  | "in_execution"
  | "completed";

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
  | "needs_approval"
  | "in_execution";

export type Sensitivity = "Low" | "Balanced" | "High";

export interface Channel {
  id: string;
  name: string;
  purpose: string;
  linkedMessageCount: number;
  isSelected: boolean;
}

export interface SourceMessage {
  id: string;
  channelId: string;
  userName: string;
  timestamp: string;
  content: string;
  highlights: string[];
}

export interface TimelineEvent {
  id: string;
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
  goals: ContextGoal[];
  teamRoles: TeamMember[];
  channelRoles: ChannelRole[];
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
  serverIcon: string;
  category: string;
  lastSyncedAt: string;
  channels: Channel[];
  members: TeamMember[];
  tasks: Task[];
  context: BoardContext;
}

export interface BoardStats {
  totalTasks: number;
  detected: number;
  waitingForApproval: number;
  ready: number;
  inExecution: number;
  completed: number;
  completedThisWeek: number;
  aiSuggestionsPending: number;
}
