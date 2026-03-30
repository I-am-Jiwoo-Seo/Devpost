export type ApprovalProvider = "civic" | "manual";

export type ApprovalStatus = "approved" | "rejected";

export interface ApprovalDecision {
  id: string;
  taskId: string;
  workspaceId: string;
  actorId: string;
  provider: ApprovalProvider;
  status: ApprovalStatus;
  rationale: string | null;
  createdAt: string;
}
