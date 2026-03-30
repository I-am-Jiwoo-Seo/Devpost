import { z } from "zod";

import type {
  MeetingExecutionState,
  MeetingPlanResponse,
} from "@/lib/agents/schemas/meeting-plan";
import type { DemoScenarioId } from "@/lib/demo/mode";
import type { MeetingWorkflowExecutionResponse } from "@/lib/workflows/meeting-execution";
import {
  deriveMeetingWorkflowState,
  derivePreflightReadiness,
  deriveTimelineStages,
  type MeetingWorkflowSource,
} from "@/lib/workflows/status";

export const workflowRunSummarySchema = z
  .object({
    headline: z.string(),
    sourceLabel: z.string(),
    permissionSummary: z.string(),
    executedActionLabels: z.array(z.string()),
    outputLabels: z.array(z.string()),
    blockerSummary: z.string().nullable(),
    statusLabel: z.string(),
  })
  .strict();

export const meetingWorkflowRunSchema = z
  .object({
    runId: z.string(),
    scenarioId: z.string().nullable(),
    startedAt: z.string(),
    updatedAt: z.string(),
    completedAt: z.string().nullable(),
    workflowState: z.string(),
    summary: workflowRunSummarySchema,
  })
  .strict();

export type WorkflowRunSummary = z.infer<typeof workflowRunSummarySchema>;
export type MeetingWorkflowRun = z.infer<typeof meetingWorkflowRunSchema>;

function getSourceLabel(result: MeetingPlanResponse, scenarioId: DemoScenarioId | null) {
  if (scenarioId) {
    return `Demo scenario: ${scenarioId}`;
  }

  if (result.context.source === "fixture") {
    return `Fixture: ${result.context.fixtureId ?? "local fixture"}`;
  }

  return `Slack: ${result.context.channelNames.join(", ") || "workspace context"}`;
}

function getExecutedActionLabels(executionState: MeetingExecutionState) {
  const labels: string[] = [];

  if (executionState.calendarEvent?.status !== "failed") {
    if (executionState.calendarEvent) {
      labels.push("Calendar event");
    }
  }

  if (executionState.gmailDraft?.status !== "failed") {
    if (executionState.gmailDraft) {
      labels.push("Gmail draft");
    }
  }

  if (executionState.gmailSend?.status !== "failed") {
    if (executionState.gmailSend) {
      labels.push("Email send");
    }
  }

  if (executionState.slackPost?.status !== "failed") {
    if (executionState.slackPost) {
      labels.push("Slack update");
    }
  }

  return labels;
}

function getOutputLabels(executionState: MeetingExecutionState) {
  const outputs: string[] = [];

  if (executionState.calendarEvent?.htmlLink) {
    outputs.push("Calendar link");
  }

  if (executionState.calendarEvent?.meetLink) {
    outputs.push("Google Meet link");
  }

  if (executionState.gmailDraft?.draftId) {
    outputs.push("Gmail draft");
  }

  if (executionState.gmailSend?.messageId) {
    outputs.push("Sent email");
  }

  if (executionState.slackPost?.messageTs) {
    outputs.push("Slack confirmation");
  }

  return outputs;
}

export function summarizeWorkflowRun(input: {
  result: MeetingPlanResponse;
  executionState: MeetingExecutionState;
  workflowResult?: MeetingWorkflowExecutionResponse | null;
  scenarioId?: DemoScenarioId | null;
}): WorkflowRunSummary {
  const source: MeetingWorkflowSource = {
    plan: input.result.plan,
    permissionStatus: input.result.permissionStatus,
    googleStatus: input.result.googleStatus,
    nextActions: input.result.nextActions,
  };
  const preflight = input.workflowResult?.preflight ??
    derivePreflightReadiness(source, input.executionState);
  const workflowState =
    input.workflowResult?.workflowState ??
    deriveMeetingWorkflowState({
      source,
      executionState: input.executionState,
    });

  return workflowRunSummarySchema.parse({
    headline:
      workflowState === "completed"
        ? "Meeting workflow completed"
        : workflowState === "partial_success"
          ? "Meeting workflow completed with partial success"
          : workflowState === "failed"
            ? "Meeting workflow failed"
            : workflowState === "blocked"
              ? "Meeting workflow is blocked"
              : "Meeting workflow ready for review",
    sourceLabel: getSourceLabel(input.result, input.scenarioId ?? null),
    permissionSummary: input.result.permissionStatus.missingPermissions.length
      ? `${input.result.permissionStatus.missingPermissions.length} scoped permission(s) still missing`
      : "Required permissions are granted",
    executedActionLabels: getExecutedActionLabels(input.executionState),
    outputLabels: getOutputLabels(input.executionState),
    blockerSummary: preflight.blockers[0] ?? null,
    statusLabel: workflowState,
  });
}

export function buildWorkflowRunSnapshot(input: {
  runId: string;
  result: MeetingPlanResponse;
  executionState: MeetingExecutionState;
  workflowResult?: MeetingWorkflowExecutionResponse | null;
  scenarioId?: DemoScenarioId | null;
  startedAt?: string;
}): MeetingWorkflowRun {
  const source: MeetingWorkflowSource = {
    plan: input.result.plan,
    permissionStatus: input.result.permissionStatus,
    googleStatus: input.result.googleStatus,
    nextActions: input.result.nextActions,
  };
  const timeline =
    input.workflowResult?.timeline ??
    deriveTimelineStages({
      source,
      executionState: input.executionState,
    });
  const completedAt = timeline.some(
    (stage) =>
      stage.id === "gmail_draft" ||
      stage.id === "gmail_send" ||
      stage.id === "calendar_event"
  )
    ? new Date().toISOString()
    : null;

  return meetingWorkflowRunSchema.parse({
    runId: input.runId,
    scenarioId: input.scenarioId ?? null,
    startedAt: input.startedAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt,
    workflowState:
      input.workflowResult?.workflowState ??
      deriveMeetingWorkflowState({
        source,
        executionState: input.executionState,
      }),
    summary: summarizeWorkflowRun(input),
  });
}
