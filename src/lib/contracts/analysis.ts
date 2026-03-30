export type AnalysisProvider = "gemini" | "system";

export type AnalysisRunStatus = "queued" | "running" | "completed" | "failed";

export type TaskArtifactKind =
  | "meeting_note"
  | "message_preview"
  | "checklist";

export interface AnalysisRun {
  id: string;
  workspaceId: string;
  provider: AnalysisProvider;
  model: string;
  status: AnalysisRunStatus;
  promptVersion: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskArtifact {
  id: string;
  taskId: string;
  analysisRunId: string | null;
  kind: TaskArtifactKind;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}
