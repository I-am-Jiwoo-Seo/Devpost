import { NextResponse } from "next/server";

import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { executeTask } from "@/lib/tasks/execute-task";

export const runtime = "nodejs";

interface TaskExecuteRouteContext {
  params: Promise<{
    taskId: string;
  }>;
}

export async function POST(_request: Request, context: TaskExecuteRouteContext) {
  const { taskId } = await context.params;

  try {
    const actor = await requireCivicWorkflowUser();
    const result = await executeTask(taskId, actor);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown task execution failure";
    const status =
      message.includes("[auth]")
        ? 401
        : message.includes("not found")
        ? 404
        : message.includes("cannot be executed")
          ? 409
          : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
