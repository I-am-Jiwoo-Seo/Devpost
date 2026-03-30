export type TaskStatus = "waiting_approval" | "executed" | "dismissed";

export type TaskType = "bug" | "task" | "deadline" | "decision" | "idea";

export type Priority = "low" | "medium" | "high" | "critical";

export type ExecutionType = "automatic" | "user_action";

export type VerificationType = "none" | "civic";

export type SuggestedOutputType =
  | "none"
  | "checklist"
  | "message_preview"
  | "meeting_note";

export type TaskOwnerType = "current_user" | "other_person" | "shared" | "unknown";

export interface TaskRecord {
  id: string;
  workspaceId: string;
  analysisRunId: string | null;
  title: string;
  type: TaskType;
  status: TaskStatus;
  priority: Priority;
  confidence: number;
  assigneeMemberId: string | null;
  dueDate: string | null;
  latestUpdate: string;
  executionStatus: string | null;
  executionType: ExecutionType;
  requiresVerification: boolean;
  verificationType: VerificationType;
  suggestedOutputType: SuggestedOutputType;
  relevantToUser: boolean;
  relevanceReason: string;
  ownerName: string | null;
  ownerType: TaskOwnerType;
  requiresUserAction: boolean;
  aiReasoning: string;
  whyItMatters: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskSourceLink {
  id: string;
  taskId: string;
  messageId: string;
  highlightText: string[];
  createdAt: string;
}

export interface TaskTimelineEvent {
  id: string;
  taskId: string;
  actorId: string | null;
  title: string;
  description: string;
  actorLabel: string;
  timestamp: string;
  createdAt: string;
}
