import { z } from "zod";

import {
  type MeetingExecutionState,
  meetingExecutionStateSchema,
  meetingPlanResponseSchema,
  type MeetingPlan,
  meetingToolExecutionResponseSchema,
  type MeetingToolExecutionResponse,
} from "@/lib/agents/schemas/meeting-plan";
import { type MeetingActionToolName } from "@/lib/agents/tools/registry";
import { buildMeetingPermissionReadiness } from "@/lib/agents/permission-planning";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getDemoScenarioMetadata } from "@/lib/demo/workflow-fixtures";
import { isDemoModeEnabled, type DemoScenarioId } from "@/lib/demo/mode";
import {
  deriveMeetingWorkflowState,
  derivePreflightReadiness,
  deriveTimelineStages,
  meetingPreflightSummarySchema,
  meetingWorkflowStateSchema,
  meetingWorkflowTimelineStageSchema,
  type MeetingWorkflowSource,
} from "@/lib/workflows/status";
import { executeMeetingToolWithGates } from "@/lib/workflows/meeting-tool";
import { postMeetingUpdateToSlackViaCivic } from "@/lib/civic/meeting-actions";

export const meetingWorkflowExecutionActionSchema = z.enum([
  "approve_and_run",
  "retry_failed",
]);

export const meetingWorkflowExecutionRequestSchema = z
  .object({
    runId: z.string().trim().optional(),
    workspaceId: z.string().trim().optional(),
    demoScenarioId: z
      .enum([
        "happy_path",
        "clarification_case",
        "permission_blocked",
        "partial_success_case",
      ])
      .optional(),
    action: meetingWorkflowExecutionActionSchema,
    plan: meetingPlanResponseSchema.shape.plan,
    executionState: meetingExecutionStateSchema.optional(),
  })
  .strict();

export const meetingWorkflowExecutionResponseSchema = z
  .object({
    runId: z.string(),
    durationMs: z.number().int().nonnegative(),
    demo: z
      .object({
        enabled: z.boolean(),
        scenarioId: z.string().nullable(),
        label: z.string().nullable(),
        simulated: z.boolean(),
        note: z.string().nullable(),
      })
      .strict(),
    action: meetingWorkflowExecutionActionSchema,
    workflowState: meetingWorkflowStateSchema,
    preflight: meetingPreflightSummarySchema,
    timeline: z.array(meetingWorkflowTimelineStageSchema),
    executionState: meetingExecutionStateSchema,
    stepResults: z.array(meetingToolExecutionResponseSchema),
    note: z.string(),
  })
  .strict();

export type MeetingWorkflowExecutionRequest = z.infer<
  typeof meetingWorkflowExecutionRequestSchema
>;
export type MeetingWorkflowExecutionResponse = z.infer<
  typeof meetingWorkflowExecutionResponseSchema
>;

function getEmptyExecutionState(): MeetingExecutionState {
  return {
    calendarEvent: null,
    gmailDraft: null,
    gmailSend: null,
    slackPost: null,
  };
}

function getApproveAndRunSequence(
  source: MeetingWorkflowSource
): MeetingActionToolName[] {
  return source.nextActions
    .filter(
      (action) =>
        action.toolName !== "sendAgendaEmail" && action.status !== "not_required"
    )
    .map((action) => action.toolName as MeetingActionToolName);
}

function getRetrySequence(
  source: MeetingWorkflowSource,
  executionState: MeetingExecutionState
): MeetingActionToolName[] {
  const retrySequence: MeetingActionToolName[] = [];

  if (executionState.calendarEvent?.status === "failed") {
    retrySequence.push("createCalendarEvent");
  }

  if (executionState.gmailDraft?.status === "failed") {
    retrySequence.push("draftAgendaEmail");
  }

  if (executionState.gmailSend?.status === "failed") {
    retrySequence.push("sendAgendaEmail");
  }

  if (retrySequence.length) {
    return retrySequence;
  }

  return getApproveAndRunSequence(source).filter((toolName) => {
    const action = source.nextActions.find((entry) => entry.toolName === toolName);
    return action?.status === "available";
  });
}

async function maybePostMeetingToSlack(input: {
  workspaceId?: string;
  civicUser: CivicWorkflowUser;
  plan: MeetingPlan;
  executionState: MeetingExecutionState;
  action: MeetingWorkflowExecutionRequest["action"];
}) {
  if (!input.workspaceId) {
    return input.executionState;
  }

  if (!input.executionState.calendarEvent) {
    return input.executionState;
  }

  if (input.executionState.calendarEvent.status === "failed") {
    return input.executionState;
  }

  if (
    input.action !== "retry_failed" &&
    input.executionState.slackPost &&
    input.executionState.slackPost.status === "executed"
  ) {
    return input.executionState;
  }

  if (
    input.action === "retry_failed" &&
    input.executionState.slackPost &&
    input.executionState.slackPost.status !== "failed"
  ) {
    return input.executionState;
  }

  const slackPost = await postMeetingUpdateToSlackViaCivic({
    workspaceId: input.workspaceId,
    actor: input.civicUser,
    plan: input.plan,
    executionState: input.executionState,
  });

  return {
    ...input.executionState,
    slackPost,
  };
}

function buildWorkflowSource(
  plan: MeetingPlan,
  readiness: Awaited<ReturnType<typeof buildMeetingPermissionReadiness>>
): MeetingWorkflowSource {
  return {
    plan: {
      ...plan,
      requiredPermissions: readiness.requestedPermissions,
    },
    permissionStatus: readiness.permissionStatus,
    googleStatus: readiness.googleStatus,
    nextActions: readiness.nextActions,
  };
}

export async function executeMeetingWorkflow(input: {
  runId: string;
  action: MeetingWorkflowExecutionRequest["action"];
  plan: MeetingPlan;
  workspaceId?: string;
  executionState?: MeetingExecutionState;
  civicUser: CivicWorkflowUser;
  demoScenarioId?: DemoScenarioId | null;
}): Promise<MeetingWorkflowExecutionResponse> {
  const startedAt = Date.now();
  const executionState = input.executionState ?? getEmptyExecutionState();
  const readiness = await buildMeetingPermissionReadiness(input.plan, input.civicUser, {
    workspaceId: input.workspaceId ?? null,
  });
  const source = buildWorkflowSource(input.plan, readiness);
  const sequence =
    input.action === "retry_failed"
      ? getRetrySequence(source, executionState)
      : getApproveAndRunSequence(source);

  let currentState = executionState;
  const stepResults: MeetingToolExecutionResponse[] = [];

  for (const toolName of sequence) {
    const result = await executeMeetingToolWithGates({
      runId: input.runId,
      toolName,
      plan: input.plan,
      workspaceId: input.workspaceId,
      executionState: currentState,
      civicUser: input.civicUser,
      demoScenarioId: input.demoScenarioId ?? null,
    });
    stepResults.push(result);
    currentState = result.executionState;

    if (result.status === "failed") {
      break;
    }
  }

  currentState = await maybePostMeetingToSlack({
    workspaceId: input.workspaceId,
    civicUser: input.civicUser,
    plan: input.plan,
    executionState: currentState,
    action: input.action,
  });

  const workflowState = deriveMeetingWorkflowState({
    source,
    executionState: currentState,
    pendingWorkflow: false,
  });
  const preflight = derivePreflightReadiness(source, currentState);
  const timeline = deriveTimelineStages({
    source,
    executionState: currentState,
    pendingToolName: null,
  });
  const note =
    !sequence.length
      ? "No executable step is currently ready. Review the blockers below."
      : workflowState === "completed"
        ? "Workflow executed successfully."
        : workflowState === "partial_success"
          ? "Workflow completed with partial success. Review the timeline for skipped, blocked, or missing steps."
          : workflowState === "failed"
            ? "Workflow failed before every requested step could complete."
            : "Workflow stopped before completion. Review the blockers and retry only the missing steps.";

  return meetingWorkflowExecutionResponseSchema.parse({
    runId: input.runId,
    durationMs: Date.now() - startedAt,
    demo: {
      enabled: isDemoModeEnabled(),
      ...getDemoScenarioMetadata(input.demoScenarioId ?? null),
    },
    action: input.action,
    workflowState,
    preflight,
    timeline,
    executionState: currentState,
    stepResults,
    note,
  });
}
