import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { dismissTask } from "@/lib/tasks/dismiss-task";
import { executeTask } from "@/lib/tasks/execute-task";

export type TaskDecision = "approve" | "reject";
export type DecideTaskResult =
  | ({ decision: "approve" } & Awaited<ReturnType<typeof executeTask>>)
  | ({ decision: "reject" } & Awaited<ReturnType<typeof dismissTask>>);

export async function decideTask(
  taskId: string,
  decision: TaskDecision,
  actor: CivicWorkflowUser
): Promise<DecideTaskResult> {
  if (decision === "approve") {
    const result = await executeTask(taskId, actor);
    return {
      decision,
      ...result,
    };
  }

  const result = await dismissTask(taskId, actor);
  return {
    decision,
    ...result,
  };
}
