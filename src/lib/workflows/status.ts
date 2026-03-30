import { z } from "zod";

import type {
  MeetingExecutionState,
  MeetingPlanResponse,
} from "@/lib/agents/schemas/meeting-plan";
import type { MeetingActionToolName } from "@/lib/agents/tools/registry";

export const meetingWorkflowStateSchema = z.enum([
  "detected",
  "approval_required",
  "blocked",
  "ready",
  "executing",
  "partial_success",
  "completed",
  "failed",
]);

export const workflowTimelineStageStatusSchema = z.enum([
  "pending",
  "blocked",
  "skipped",
  "in_progress",
  "success",
  "partial_success",
  "failed",
]);

export const meetingPreflightSummarySchema = z
  .object({
    summary: z.string(),
    meetingPlanStatus: z.enum(["valid", "needs_clarification", "no_action"]),
    blockers: z.array(z.string()),
    warnings: z.array(z.string()),
    availableActions: z.array(z.string()),
    blockedActions: z.array(
      z
        .object({
          toolName: z.string(),
          reason: z.string(),
        })
        .strict()
    ),
    canApproveAndRun: z.boolean(),
    canRetry: z.boolean(),
  })
  .strict();

export const meetingWorkflowTimelineStageSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    description: z.string(),
    status: workflowTimelineStageStatusSchema,
  })
  .strict();

export type MeetingWorkflowState = z.infer<typeof meetingWorkflowStateSchema>;
export type WorkflowTimelineStageStatus = z.infer<
  typeof workflowTimelineStageStatusSchema
>;
export type MeetingPreflightSummary = z.infer<typeof meetingPreflightSummarySchema>;
export type MeetingWorkflowTimelineStage = z.infer<
  typeof meetingWorkflowTimelineStageSchema
>;

export interface MeetingWorkflowSource {
  plan: MeetingPlanResponse["plan"];
  permissionStatus: MeetingPlanResponse["permissionStatus"];
  googleStatus: MeetingPlanResponse["googleStatus"];
  nextActions: MeetingPlanResponse["nextActions"];
}

function getEmptyExecutionState(): MeetingExecutionState {
  return {
    calendarEvent: null,
    gmailDraft: null,
    gmailSend: null,
    slackPost: null,
  };
}

function hasAnyExecutionResult(state: MeetingExecutionState) {
  return Boolean(state.calendarEvent || state.gmailDraft || state.gmailSend);
}

function getBlockedReasonLabel(reason: string): string {
  switch (reason) {
    case "missing_civic_permission":
      return "Missing Civic permission";
    case "google_not_configured":
      return "Google is not configured";
    case "google_not_connected":
      return "Google account is not connected";
    case "google_token_invalid":
      return "Google account needs reconnect";
    case "missing_google_scope":
      return "Google OAuth scope is missing";
    default:
      return reason;
  }
}

function getActionSummaryLabel(toolName: string): string {
  switch (toolName) {
    case "createCalendarEvent":
      return "create the Google Calendar event";
    case "draftAgendaEmail":
      return "draft the Gmail agenda email";
    case "sendAgendaEmail":
      return "send the Gmail agenda email";
    default:
      return toolName;
  }
}

export function derivePreflightReadiness(
  source: MeetingWorkflowSource,
  executionState?: MeetingExecutionState
): MeetingPreflightSummary {
  const state = executionState ?? getEmptyExecutionState();
  const availableActions = source.nextActions
    .filter((action) => action.status === "available")
    .map((action) => action.toolName);
  const blockedActions = source.nextActions
    .filter((action) => action.status !== "available" && action.status !== "not_required")
    .map((action) => ({
      toolName: action.toolName,
      reason: action.blockedReasons.map(getBlockedReasonLabel).join(", "),
    }));
  const blockers: string[] = [];
  const warnings: string[] = [];

  let meetingPlanStatus: MeetingPreflightSummary["meetingPlanStatus"] = "valid";

  if (source.plan.intent === "no_action") {
    meetingPlanStatus = "no_action";
    blockers.push("The current Slack conversation does not require a meeting workflow.");
  } else if (source.plan.intent === "needs_clarification") {
    meetingPlanStatus = "needs_clarification";
    blockers.push(
      "The meeting plan still needs clarification before the workflow can run safely."
    );
  }

  if (
    source.nextActions.some((action) => action.toolName === "createCalendarEvent") &&
    !source.plan.proposedTime.isoStart
  ) {
    blockers.push("A meeting time is still missing, so Calendar event creation is blocked.");
  }

  const attendeeEmails = source.plan.attendees.filter((attendee) => attendee.email);

  if (!attendeeEmails.length) {
    warnings.push("No attendee email addresses were captured yet.");
  } else if (attendeeEmails.length < source.plan.attendees.length) {
    warnings.push(
      "Some attendees do not have email addresses yet, so Google invites or Gmail recipients may be incomplete."
    );
  }

  if (
    source.googleStatus.mode === "configured" &&
    source.googleStatus.connected &&
    !source.googleStatus.tokenReady
  ) {
    blockers.push(
      "Reconnect Google before execution can continue. The saved Google session is no longer valid for this environment."
    );
  }

  if (
    source.googleStatus.mode === "configured" &&
    source.googleStatus.connected &&
    source.googleStatus.missingScopes.length
  ) {
    warnings.push("Google is connected, but additional OAuth scopes are still required for some actions.");
  }

  const canApproveAndRun =
    meetingPlanStatus === "valid" &&
    availableActions.some(
      (toolName) => toolName === "createCalendarEvent" || toolName === "draftAgendaEmail"
    );
  const canRetry =
    Boolean(state.calendarEvent?.status === "failed") ||
    Boolean(state.gmailDraft?.status === "failed") ||
    Boolean(state.gmailSend?.status === "failed");

  let summary = "Review the detected Slack signal and approve execution when you are ready.";

  if (meetingPlanStatus === "no_action") {
    summary = "No meeting action is recommended for this Slack conversation.";
  } else if (meetingPlanStatus === "needs_clarification") {
    summary = "The agent needs clarification before it can safely run the meeting workflow.";
  } else if (
    availableActions.includes("createCalendarEvent") &&
    availableActions.includes("draftAgendaEmail")
  ) {
    summary = "Ready to create the Calendar event and draft the agenda email.";
  } else if (availableActions.includes("createCalendarEvent")) {
    summary = "Ready to create the Calendar event only.";
  } else if (availableActions.includes("draftAgendaEmail")) {
    summary = "Ready to draft the agenda email only.";
  } else if (blockedActions.length) {
    summary = `Execution is blocked: ${blockedActions
      .map((action) => `${getActionSummaryLabel(action.toolName)} (${action.reason})`)
      .join("; ")}.`;
  }

  return meetingPreflightSummarySchema.parse({
    summary,
    meetingPlanStatus,
    blockers,
    warnings,
    availableActions,
    blockedActions,
    canApproveAndRun,
    canRetry,
  });
}

export function deriveMeetingWorkflowState(input: {
  source: MeetingWorkflowSource;
  executionState?: MeetingExecutionState;
  pendingToolName?: MeetingActionToolName | null;
  pendingWorkflow?: boolean;
}): MeetingWorkflowState {
  const state = input.executionState ?? getEmptyExecutionState();
  const preflight = derivePreflightReadiness(input.source, state);

  if (input.pendingWorkflow || input.pendingToolName) {
    return "executing";
  }

  const results = [
    state.calendarEvent,
    state.gmailDraft,
    state.gmailSend,
    state.slackPost,
  ].filter(Boolean);
  const hasFailures = results.some((result) => result?.status === "failed");
  const hasPartial = results.some((result) => result?.status === "partial_success");
  const hasSuccess = results.some((result) => result?.status === "executed");

  if (hasFailures && (hasSuccess || hasPartial)) {
    return "partial_success";
  }

  if (hasFailures) {
    return "failed";
  }

  if (hasPartial) {
    return "partial_success";
  }

  if (hasSuccess) {
    return "completed";
  }

  if (preflight.meetingPlanStatus === "no_action") {
    return "detected";
  }

  if (preflight.canApproveAndRun && !preflight.blockers.length) {
    return "ready";
  }

  if (preflight.availableActions.length) {
    return "approval_required";
  }

  return "blocked";
}

function buildStage(
  id: string,
  label: string,
  description: string,
  status: WorkflowTimelineStageStatus
): MeetingWorkflowTimelineStage {
  return {
    id,
    label,
    description,
    status,
  };
}

export function deriveTimelineStages(input: {
  source: MeetingWorkflowSource;
  executionState?: MeetingExecutionState;
  pendingToolName?: MeetingActionToolName | null;
}): MeetingWorkflowTimelineStage[] {
  const state = input.executionState ?? getEmptyExecutionState();
  const preflight = derivePreflightReadiness(input.source, state);
  const actionByName = new Map(
    input.source.nextActions.map((action) => [action.toolName, action] as const)
  );
  const calendarAction = actionByName.get("createCalendarEvent");
  const draftAction = actionByName.get("draftAgendaEmail");
  const sendAction = actionByName.get("sendAgendaEmail");

  const permissionsStatus = input.source.permissionStatus.missingPermissions.length
    ? "blocked"
    : "success";
  const googleStatus: WorkflowTimelineStageStatus =
    input.source.googleStatus.mode === "not_configured" ||
    input.source.googleStatus.mode === "disconnected" ||
    input.source.googleStatus.mode === "unauthenticated" ||
    !input.source.googleStatus.tokenReady ||
    input.source.googleStatus.missingScopes.length
      ? "blocked"
      : input.source.nextActions.length
        ? "success"
        : "skipped";

  const calendarStatus: WorkflowTimelineStageStatus = state.calendarEvent
    ? state.calendarEvent.status === "failed"
      ? "failed"
      : state.calendarEvent.status === "partial_success"
        ? "partial_success"
        : "success"
    : input.pendingToolName === "createCalendarEvent"
      ? "in_progress"
      : !calendarAction
        ? "skipped"
        : calendarAction.status === "available"
          ? "pending"
          : "blocked";

  const meetStatus: WorkflowTimelineStageStatus = state.calendarEvent
    ? state.calendarEvent.meetLink
      ? "success"
      : state.calendarEvent.status === "failed"
        ? "failed"
        : "partial_success"
    : input.pendingToolName === "createCalendarEvent"
      ? "in_progress"
      : !calendarAction
        ? "skipped"
        : calendarAction.status === "available"
          ? "pending"
          : "blocked";

  const draftStatus: WorkflowTimelineStageStatus = state.gmailDraft
    ? state.gmailDraft.status === "failed"
      ? "failed"
      : state.gmailDraft.status === "partial_success"
        ? "partial_success"
        : "success"
    : input.pendingToolName === "draftAgendaEmail"
      ? "in_progress"
      : !draftAction
        ? "skipped"
        : draftAction.status === "available"
          ? "pending"
          : "blocked";

  const sendStatus: WorkflowTimelineStageStatus = state.gmailSend
    ? state.gmailSend.status === "failed"
      ? "failed"
      : "success"
    : input.pendingToolName === "sendAgendaEmail"
      ? "in_progress"
      : !sendAction
        ? "skipped"
        : sendAction.status === "available"
          ? hasAnyExecutionResult(state)
            ? "skipped"
            : "pending"
          : "blocked";
  const slackPostStatus: WorkflowTimelineStageStatus = state.slackPost
    ? state.slackPost.status === "failed"
      ? "failed"
      : "success"
    : !state.calendarEvent
      ? "skipped"
      : state.calendarEvent.status === "failed"
        ? "skipped"
        : "pending";

  return [
    buildStage(
      "slack_signal",
      "Slack signal detected",
      "The workflow started from grounded Slack context.",
      "success"
    ),
    buildStage(
      "meeting_plan",
      "Meeting plan drafted",
      preflight.meetingPlanStatus === "needs_clarification"
        ? "The agent drafted a plan, but it still needs clarification."
        : preflight.meetingPlanStatus === "no_action"
          ? "The agent analyzed the thread and found no meeting action."
          : "The agent drafted a reviewable meeting plan.",
      preflight.meetingPlanStatus === "needs_clarification"
        ? "partial_success"
        : "success"
    ),
    buildStage(
      "permissions",
      "Permissions evaluated",
      input.source.permissionStatus.note ?? "Civic-scoped permissions have been checked.",
      permissionsStatus
    ),
    buildStage(
      "google_connection",
      "Google account checked",
      input.source.googleStatus.note ?? "Google account readiness has been checked.",
      googleStatus
    ),
    buildStage(
      "calendar_event",
      "Calendar event created",
      "Creates the Google Calendar event for the proposed meeting.",
      calendarStatus
    ),
    buildStage(
      "meet_link",
      "Google Meet link created",
      "Attaches a Google Meet conference link to the event when available.",
      meetStatus
    ),
    buildStage(
      "gmail_draft",
      "Gmail draft created",
      "Prepares the agenda email draft with the meeting context and link.",
      draftStatus
    ),
    buildStage(
      "gmail_send",
      "Email sent",
      "Sends the Gmail agenda email only when explicitly triggered and separately permitted.",
      sendStatus
    ),
    buildStage(
      "slack_post",
      "Slack update posted",
      "Posts the meeting link and agenda summary back into the originating Slack channel.",
      slackPostStatus
    ),
  ];
}
