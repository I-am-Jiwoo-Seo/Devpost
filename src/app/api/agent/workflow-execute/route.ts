import { NextRequest, NextResponse } from "next/server";

import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { logWorkflowEvent } from "@/lib/audit/logging";
import { AppProviderError } from "@/lib/providers/errors";
import {
  executeMeetingWorkflow,
  meetingWorkflowExecutionRequestSchema,
} from "@/lib/workflows/meeting-execution";
import {
  getWorkflowExecutionKey,
  withExecutionLock,
} from "@/lib/workflows/idempotency";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const input = meetingWorkflowExecutionRequestSchema.parse(rawBody);
    const civicUser = await requireCivicWorkflowUser();

    const runId = input.runId ?? crypto.randomUUID();
    const lockKey = getWorkflowExecutionKey({
      actorId: civicUser.id,
      runId,
      type: "workflow",
      action: input.action,
    });
    const result = await withExecutionLock(lockKey, () =>
      executeMeetingWorkflow({
        runId,
        action: input.action,
        plan: input.plan,
        workspaceId: input.workspaceId,
        executionState: input.executionState,
        civicUser,
        demoScenarioId: input.demoScenarioId ?? null,
      })
    );

    logWorkflowEvent("execution_completed", {
      runId: result.runId,
      actorId: civicUser.id,
      action: input.action,
      workflowState: result.workflowState,
      stepCount: result.stepResults.length,
      demoScenarioId: result.demo.scenarioId,
      durationMs: result.durationMs,
    });

    return NextResponse.json(result);
  } catch (error) {
    const providerError =
      error instanceof AppProviderError ? error : null;
    const message = providerError
      ? providerError.userMessage
      : error instanceof Error
        ? error.message
        : "Unknown meeting workflow failure";
    const status = providerError?.statusCode ?? (message.startsWith("[auth]") ? 401 : 400);
    logWorkflowEvent(
      "execution_failed",
      {
        statusCode: status,
        code: providerError?.code ?? null,
        message,
      },
      status >= 500 ? "error" : "warn"
    );
    return NextResponse.json({ error: message }, { status });
  }
}
