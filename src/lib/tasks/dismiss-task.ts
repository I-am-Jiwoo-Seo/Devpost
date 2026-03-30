import { createApprovalDecision } from "@/lib/repositories/approvals";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import {
  createTaskTimelineEvents,
  getTaskById,
  updateTaskById,
} from "@/lib/repositories/tasks";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TimelineEvent } from "@/lib/types";

export interface DismissTaskResult {
  taskId: string;
  workspaceId: string;
  status: "dismissed";
  latestUpdate: string;
  executionStatus: null;
  approvalDecisionId: string;
  timelineEvents: TimelineEvent[];
}

const DISMISS_UPDATE =
  "Rejected during review and removed from the active queue. The task history remains available in the drawer.";

export async function dismissTask(
  taskId: string,
  actor: CivicWorkflowUser
): Promise<DismissTaskResult> {
  const supabase = createSupabaseServerClient();
  const task = await getTaskById(taskId, supabase);

  if (!task) {
    throw new Error(`[dismiss] Task ${taskId} was not found.`);
  }

  if (task.status !== "waiting_approval") {
    throw new Error(
      `[dismiss] Task ${taskId} is not waiting for approval and cannot be dismissed.`
    );
  }

  console.info(`[dismiss] started task=${taskId}`);

  try {
    const approval = await createApprovalDecision(
      {
        taskId: task.id,
        workspaceId: task.workspaceId,
        actorId: actor.id,
        provider: "civic",
        status: "rejected",
        rationale: `Rejected from the waiting for approval queue by ${actor.displayName}.`,
      },
      supabase
    );

    console.info(`[dismiss] approval written task=${taskId} approval=${approval.id}`);

    const updatedTask = await updateTaskById(
      task.id,
      {
        status: "dismissed",
        latestUpdate: DISMISS_UPDATE,
        executionStatus: null,
      },
      supabase
    );

    console.info(`[dismiss] task status updated task=${taskId} status=${updatedTask.status}`);

    const timelineEvents = await createTaskTimelineEvents(
      [
        {
          taskId: task.id,
          actorId: actor.id,
          title: "Task dismissed",
          description:
            "A reviewer rejected this task and removed it from the active execution queue without deleting its history.",
          actorLabel: actor.displayName,
          timestamp: approval.createdAt,
        },
      ],
      supabase
    );

    console.info(
      `[dismiss] timeline events written task=${taskId} count=${timelineEvents.length}`
    );

    return {
      taskId: task.id,
      workspaceId: task.workspaceId,
      status: "dismissed",
      latestUpdate: updatedTask.latestUpdate,
      executionStatus: null,
      approvalDecisionId: approval.id,
      timelineEvents: timelineEvents.map((event) => ({
        id: event.id,
        actorId: event.actorId,
        title: event.title,
        description: event.description,
        actor: event.actorLabel,
        timestamp: event.timestamp,
      })),
    };
  } catch (error) {
    console.error(`[dismiss] failed task=${taskId}`, error);
    throw error;
  }
}
