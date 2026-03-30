import { NextResponse } from "next/server";

import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { dismissTask } from "@/lib/tasks/dismiss-task";

export const runtime = "nodejs";

interface TaskDismissRouteContext {
  params: Promise<{
    taskId: string;
  }>;
}

export async function POST(_request: Request, context: TaskDismissRouteContext) {
  const { taskId } = await context.params;

  try {
    const actor = await requireCivicWorkflowUser();
    const result = await dismissTask(taskId, actor);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown task dismissal failure";
    const status =
      message.includes("[auth]")
        ? 401
        : message.includes("not found")
        ? 404
        : message.includes("cannot be dismissed")
          ? 409
          : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
