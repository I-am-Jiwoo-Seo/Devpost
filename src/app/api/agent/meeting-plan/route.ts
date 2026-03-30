import { NextRequest, NextResponse } from "next/server";

import { draftMeetingPlan } from "@/lib/agents/meeting-agent";
import {
  meetingPlanRequestSchema,
  meetingPlanResponseSchema,
} from "@/lib/agents/schemas/meeting-plan";
import { assertBoardAllowsAction } from "@/lib/boards/permission-enforcement";
import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { logWorkflowEvent } from "@/lib/audit/logging";
import { AppProviderError } from "@/lib/providers/errors";
import { isDemoModeEnabled } from "@/lib/demo/mode";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const input = meetingPlanRequestSchema.parse(rawBody);
    const civicUser = await getOptionalCivicWorkflowUser().catch(() => null);

    if (input.workspaceId) {
      await assertBoardAllowsAction(input.workspaceId, "read_channel_messages");
      await assertBoardAllowsAction(input.workspaceId, "access_channel_history");
      await assertBoardAllowsAction(input.workspaceId, "create_meeting_request");
    }

    if ((input.fixtureId || input.demoScenarioId) && !isDemoModeEnabled()) {
      return NextResponse.json(
        {
          error:
            "Demo fixtures are disabled in this environment. Use real Slack context instead.",
        },
        { status: 403 }
      );
    }

    logWorkflowEvent("draft_requested", {
      runId: input.runId ?? "new",
      workspaceId: input.workspaceId ?? null,
      fixtureId: input.fixtureId ?? null,
      demoScenarioId: input.demoScenarioId ?? null,
      inlineMessageCount: input.messages?.length ?? 0,
      actorId: civicUser?.id ?? "anonymous",
    });

    const result = await draftMeetingPlan(input, {
      civicUser,
    });

    logWorkflowEvent("draft_completed", {
      runId: result.runId,
      actorId: civicUser?.id ?? "anonymous",
      intent: result.plan.intent,
      durationMs: result.durationMs,
      demoScenarioId: result.demo.scenarioId,
    });

    return NextResponse.json(meetingPlanResponseSchema.parse(result));
  } catch (error) {
    const providerError = error instanceof AppProviderError ? error : null;
    const message =
      providerError?.userMessage ??
      (error instanceof Error ? error.message : "Unknown meeting agent failure");
    const status =
      providerError?.statusCode ??
      (message.startsWith("[env]")
        ? 500
        : message.includes("Provide workspaceId") ||
            message.includes("Unknown fixture")
          ? 400
          : 500);

    logWorkflowEvent(
      "draft_failed",
      { message, status },
      status >= 500 ? "error" : "warn"
    );
    return NextResponse.json({ error: message }, { status });
  }
}
