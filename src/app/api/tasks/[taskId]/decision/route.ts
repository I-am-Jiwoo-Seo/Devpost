import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { decideTask } from "@/lib/tasks/decide-task";

export const runtime = "nodejs";

const decisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
});

interface TaskDecisionRouteContext {
  params: Promise<{
    taskId: string;
  }>;
}

export async function POST(request: NextRequest, context: TaskDecisionRouteContext) {
  const { taskId } = await context.params;

  try {
    const json = (await request.json()) as unknown;
    const payload = decisionSchema.parse(json);
    const actor = await requireCivicWorkflowUser();
    const result = await decideTask(taskId, payload.decision, actor);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown task decision failure";
    const status =
      message.includes("[auth]")
        ? 401
        : message.includes("not found")
        ? 404
        : message.includes("cannot be decided")
          ? 409
          : error instanceof z.ZodError
            ? 400
            : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
