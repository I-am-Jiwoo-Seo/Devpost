import { NextRequest, NextResponse } from "next/server";

import {
  meetingToolExecutionRequestSchema,
} from "@/lib/agents/schemas/meeting-plan";
import { logWorkflowEvent } from "@/lib/audit/logging";
import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { AppProviderError } from "@/lib/providers/errors";
import {
  getWorkflowExecutionKey,
  withExecutionLock,
} from "@/lib/workflows/idempotency";
import { executeMeetingToolWithGates } from "@/lib/workflows/meeting-tool";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const input = meetingToolExecutionRequestSchema.parse(rawBody);
    const civicUser = await requireCivicWorkflowUser();

    const runId = input.runId ?? crypto.randomUUID();
    const lockKey = getWorkflowExecutionKey({
      actorId: civicUser.id,
      runId,
      type: "tool",
      action: input.toolName,
    });
    const result = await withExecutionLock(lockKey, () =>
      executeMeetingToolWithGates({
        runId,
        toolName: input.toolName,
        plan: input.plan,
        workspaceId: input.workspaceId,
        executionState: input.executionState,
        civicUser,
        demoScenarioId: input.demoScenarioId ?? null,
      })
    );

    logWorkflowEvent("tool_completed", {
      runId: result.runId,
      actorId: civicUser.id,
      toolName: input.toolName,
      status: result.status,
      blockedReasons: result.blockedReasons,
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
        : "Unknown meeting tool failure";
    const status = providerError?.statusCode ?? (message.startsWith("[auth]") ? 401 : 400);
    logWorkflowEvent(
      "tool_failed",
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
