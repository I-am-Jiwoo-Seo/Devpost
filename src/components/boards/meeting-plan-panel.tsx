"use client";

import { useUser } from "@civic/auth/react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MailCheck,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from "lucide-react";

import { MeetingOutputCards } from "@/components/boards/meeting-output-cards";
import { MeetingWorkflowDebug } from "@/components/boards/meeting-workflow-debug";
import { MeetingWorkflowSummary } from "@/components/boards/meeting-workflow-summary";
import { MeetingWorkflowTimeline } from "@/components/boards/meeting-workflow-timeline";
import { DemoScenarioSelector } from "@/components/demo/demo-scenario-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  MeetingExecutionState,
  MeetingPlanResponse,
  MeetingToolExecutionRequest,
  MeetingToolExecutionResponse,
} from "@/lib/agents/schemas/meeting-plan";
import type { DemoScenarioSummary } from "@/lib/demo/workflow-fixtures";
import type {
  MeetingWorkflowExecutionRequest,
  MeetingWorkflowExecutionResponse,
} from "@/lib/workflows/meeting-execution";
import type { MeetingWorkflowRun } from "@/lib/workflows/run-state";
import {
  deriveMeetingWorkflowState,
  derivePreflightReadiness,
  deriveTimelineStages,
  type MeetingWorkflowSource,
} from "@/lib/workflows/status";

interface MeetingPlanPanelProps {
  state: "idle" | "loading" | "success" | "error";
  result: MeetingPlanResponse | null;
  error: string | null;
  onGenerate: () => void;
  onUseFixture?: (fixtureId: "obvious_meeting_request" | "needs_clarification" | "no_action") => void;
  pendingToolName: MeetingToolExecutionRequest["toolName"] | null;
  toolResult: MeetingToolExecutionResponse | null;
  toolError: string | null;
  onRunTool: (toolName: MeetingToolExecutionRequest["toolName"]) => void;
  executionState: MeetingExecutionState;
  pendingWorkflowAction: MeetingWorkflowExecutionRequest["action"] | null;
  workflowResult: MeetingWorkflowExecutionResponse | null;
  workflowError: string | null;
  onRunWorkflow: (action: MeetingWorkflowExecutionRequest["action"]) => void;
  onRecheckReadiness: () => void;
  onResetWorkflow: () => void;
  workflowRun: MeetingWorkflowRun | null;
  demoModeEnabled: boolean;
  demoScenarios: readonly DemoScenarioSummary[];
  activeScenarioId: string | null;
  onRunDemoScenario: (scenarioId: DemoScenarioSummary["id"]) => void;
  showWorkflowDebug: boolean;
}
function formatConfidence(confidence: number) {
  return `${Math.round(confidence * 100)}%`;
}

function formatIntent(intent: MeetingPlanResponse["plan"]["intent"]) {
  switch (intent) {
    case "schedule_meeting":
      return "Schedule meeting";
    case "needs_clarification":
      return "Needs clarification";
    default:
      return "No action";
  }
}

function formatProposedTime(result: MeetingPlanResponse["plan"]["proposedTime"]) {
  if (result.naturalLanguage) {
    return result.naturalLanguage;
  }

  if (result.isoStart) {
    return result.timezone ? `${result.isoStart} (${result.timezone})` : result.isoStart;
  }

  return "Missing";
}

function formatMode(mode: MeetingPlanResponse["permissionStatus"]["mode"]) {
  switch (mode) {
    case "civic_live":
      return "Civic live";
    case "dev_fallback":
      return "Dev fallback";
    case "unauthenticated":
      return "Sign-in required";
    default:
      return "Civic disabled";
  }
}

function formatActionButtonLabel(toolName: MeetingToolExecutionRequest["toolName"]) {
  switch (toolName) {
    case "createCalendarEvent":
      return "Create event only";
    case "draftAgendaEmail":
      return "Create draft only";
    default:
      return "Send email";
  }
}

function formatActionStatus(status: MeetingPlanResponse["nextActions"][number]["status"]) {
  switch (status) {
    case "available":
      return { label: "Ready", className: "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700" };
    case "blocked_permission":
      return { label: "Missing Civic permission", className: "rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs text-rose-700" };
    case "blocked_google_configuration":
      return { label: "Google not configured", className: "rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs text-slate-700" };
    case "blocked_google_connection":
      return { label: "Connect Google", className: "rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700" };
    case "blocked_google_scope":
      return { label: "More Google scopes", className: "rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700" };
    default:
      return { label: "Not required", className: "rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700" };
  }
}

function formatGoogleMode(mode: MeetingPlanResponse["googleStatus"]["mode"]) {
  switch (mode) {
    case "configured":
      return "Connected";
    case "disconnected":
      return "Not connected";
    case "unauthenticated":
      return "Sign-in required";
    default:
      return "Not configured";
  }
}

function formatExecutionStatus(status: MeetingToolExecutionResponse["status"]) {
  switch (status) {
    case "executed":
      return { label: "Executed", className: "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700" };
    case "partial_success":
      return { label: "Partial success", className: "rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700" };
    case "failed":
      return { label: "Failed", className: "rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs text-rose-700" };
    default:
      return { label: "Blocked", className: "rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs text-rose-700" };
  }
}

function summarizeBlockedReasons(reasons: string[]) {
  if (!reasons.length) {
    return "Ready for execution.";
  }

  return reasons
    .map((reason) => {
      switch (reason) {
        case "missing_civic_permission":
          return "Requires a Civic-scoped permission grant.";
        case "google_not_configured":
          return "Google OAuth is not configured in this environment.";
        case "google_not_connected":
          return "Connect a Google account first.";
        case "missing_google_scope":
          return "Grant the missing Google OAuth scope for this action.";
        default:
          return reason;
      }
    })
    .join(" ");
}

function getWorkflowStateMeta(state: ReturnType<typeof deriveMeetingWorkflowState>) {
  switch (state) {
    case "completed":
      return {
        label: "Completed",
        className: "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700",
        description: "The approved workflow finished successfully.",
      };
    case "partial_success":
      return {
        label: "Partial success",
        className: "rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700",
        description: "Some steps succeeded, but at least one step was skipped, blocked, or only partially completed.",
      };
    case "failed":
      return {
        label: "Failed",
        className: "rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs text-rose-700",
        description: "Execution stopped because a provider call or required step failed.",
      };
    case "executing":
      return {
        label: "Executing",
        className: "rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs text-sky-700",
        description: "The workflow is currently running one or more approved steps.",
      };
    case "ready":
      return {
        label: "Ready",
        className: "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700",
        description: "The plan is valid and the currently approved actions can run now.",
      };
    case "approval_required":
      return {
        label: "Approval required",
        className: "rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs text-violet-700",
        description: "The agent has a draft plan, but it will not execute anything until you approve a step.",
      };
    case "blocked":
      return {
        label: "Blocked",
        className: "rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700",
        description: "One or more blockers must be resolved before execution can continue.",
      };
    default:
      return {
        label: "Detected",
        className: "rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700",
        description: "The Slack conversation was analyzed, but no executable workflow is ready yet.",
      };
  }
}

function getActionIntentLabel(toolName: MeetingToolExecutionRequest["toolName"]) {
  switch (toolName) {
    case "createCalendarEvent":
      return "Create the Google Calendar event and request a Meet link.";
    case "draftAgendaEmail":
      return "Create the Gmail agenda draft with the latest meeting context.";
    default:
      return "Send the Gmail agenda email after explicit approval and permission checks.";
  }
}

export function MeetingPlanPanel({
  state,
  result,
  error,
  onGenerate,
  onUseFixture,
  pendingToolName,
  toolResult,
  toolError,
  onRunTool,
  executionState,
  pendingWorkflowAction,
  workflowResult,
  workflowError,
  onRunWorkflow,
  onRecheckReadiness,
  onResetWorkflow,
  workflowRun,
  demoModeEnabled,
  demoScenarios,
  activeScenarioId,
  onRunDemoScenario,
  showWorkflowDebug,
}: MeetingPlanPanelProps) {
  const { user, signIn } = useUser();
  const isLoading = state === "loading";
  const plan = result?.plan ?? null;
  const googleStatus = result?.googleStatus ?? null;
  const workflowSource: MeetingWorkflowSource | null = result
    ? {
        plan: result.plan,
        permissionStatus: result.permissionStatus,
        googleStatus: result.googleStatus,
        nextActions: result.nextActions,
      }
    : null;
  const preflight = workflowSource
    ? pendingWorkflowAction
      ? derivePreflightReadiness(workflowSource, executionState)
      : workflowResult?.preflight ?? derivePreflightReadiness(workflowSource, executionState)
    : null;
  const timeline = workflowSource
    ? pendingWorkflowAction
      ? deriveTimelineStages({ source: workflowSource, executionState, pendingToolName })
      : workflowResult?.timeline ?? deriveTimelineStages({ source: workflowSource, executionState, pendingToolName })
    : [];
  const workflowState = workflowSource
    ? pendingWorkflowAction
      ? deriveMeetingWorkflowState({ source: workflowSource, executionState, pendingToolName, pendingWorkflow: true })
      : workflowResult?.workflowState ?? deriveMeetingWorkflowState({ source: workflowSource, executionState, pendingToolName })
    : "detected";
  const workflowMeta = getWorkflowStateMeta(workflowState);
  const latestExecutionBadge = toolResult ? formatExecutionStatus(toolResult.status) : null;
  const visibleExecutionState = workflowResult?.executionState ?? executionState;
  const availableWorkflowActions = preflight?.availableActions ?? [];
  const approveDisabledReason = !user
    ? "Sign in with Civic before approving execution."
    : preflight?.canApproveAndRun
      ? null
      : preflight?.blockers[0] ?? preflight?.blockedActions[0]?.reason ?? "Review blockers first.";
  const retryDisabledReason = !user
    ? "Sign in with Civic before retrying execution."
    : preflight?.canRetry
      ? null
      : "Nothing has failed yet.";

  return (
    <Card className="border-slate-200/90 bg-white/85">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-600">Milestone 5</Badge>
            <Badge variant="subtle" className="rounded-full px-3 py-1 text-[11px]">Demo-ready workflow</Badge>
          </div>
          <CardTitle className="text-base">Meeting workflow</CardTitle>
          <CardDescription>
            The agent proposes a meeting workflow from Slack, shows the exact scoped permissions and Google readiness required, and only executes after you approve the available steps. Demo mode is always labeled when simulated outputs are in play.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          {process.env.NODE_ENV !== "production" && onUseFixture ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => onUseFixture("obvious_meeting_request")} disabled={isLoading || Boolean(pendingWorkflowAction)} className="rounded-xl">Fixture: meeting</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => onUseFixture("needs_clarification")} disabled={isLoading || Boolean(pendingWorkflowAction)} className="rounded-xl">Fixture: unclear</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => onUseFixture("no_action")} disabled={isLoading || Boolean(pendingWorkflowAction)} className="rounded-xl">Fixture: no action</Button>
            </>
          ) : null}
          <Button type="button" onClick={onGenerate} disabled={isLoading || Boolean(pendingWorkflowAction)} className="rounded-xl border border-slate-950 bg-slate-950 px-4 text-white">
            {isLoading ? <LoaderCircle className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
            {isLoading ? "Drafting plan..." : "Draft Meeting Plan"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {demoModeEnabled ? (
          <DemoScenarioSelector
            scenarios={demoScenarios}
            activeScenarioId={activeScenarioId}
            pending={isLoading || Boolean(pendingWorkflowAction) || Boolean(pendingToolName)}
            onSelect={onRunDemoScenario}
          />
        ) : null}
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {toolError ? <p className="text-sm text-rose-600">{toolError}</p> : null}
        {workflowError ? <p className="text-sm text-rose-600">{workflowError}</p> : null}

        {!result || !plan ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-5 text-sm text-slate-500">
            The agent has not drafted a meeting workflow yet. Analyze recent Slack context to produce a structured meeting plan, then review readiness and approve execution from this panel.
          </div>
        ) : (
          <>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={workflowMeta.className}>{workflowMeta.label}</Badge>
                    {result.demo.enabled ? (
                      <Badge className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs text-sky-700">
                        {result.demo.label ?? "Demo mode"}
                      </Badge>
                    ) : null}
                    <Badge className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">Intent: {formatIntent(plan.intent)}</Badge>
                    <Badge className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">Confidence: {formatConfidence(plan.confidence)}</Badge>
                    <Badge className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">Status: {plan.status}</Badge>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-slate-950">{plan.title}</h3>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{plan.summary}</p>
                  </div>
                </div>
                <div className="max-w-sm rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
                  <p className="font-medium text-slate-900">What happens if you approve</p>
                  <p className="mt-2 leading-6">
                    {availableWorkflowActions.includes("createCalendarEvent") || availableWorkflowActions.includes("draftAgendaEmail")
                      ? "Approve and run executes the currently available event-creation and draft-creation steps in order. Sending email stays separately permissioned and must be triggered explicitly."
                      : "The agent is waiting on blockers to clear before an approval can run any real step."}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-500">{workflowMeta.description}</p>
              {result.demo.note ? (
                <p className="mt-3 text-sm leading-6 text-sky-700">{result.demo.note}</p>
              ) : null}
            </div>

            {workflowRun ? <MeetingWorkflowSummary run={workflowRun} /> : null}

            {toolResult || workflowResult ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-950">Latest execution update</span>
                  {toolResult && latestExecutionBadge ? (
                    <Badge className={latestExecutionBadge.className}>{latestExecutionBadge.label}</Badge>
                  ) : null}
                  {workflowResult ? <Badge className={workflowMeta.className}>{workflowMeta.label}</Badge> : null}
                  {result.demo.enabled ? (
                    <Badge className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs text-sky-700">
                      Demo mode {result.demo.simulated ? "simulated" : "real path"}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-2 leading-6 text-slate-600">{workflowResult?.note ?? toolResult?.note}</p>
              </div>
            ) : null}

            <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
              <div className="space-y-5">
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                    <Sparkles className="size-4 text-violet-600" />
                    Approval summary
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-700">{plan.rationale}</p>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                        <Clock3 className="size-4 text-sky-600" />
                        Proposed date and time
                      </div>
                      <p className="mt-3 text-sm text-slate-700">{formatProposedTime(plan.proposedTime)}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">Source: {plan.proposedTime.source}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                        <Link2 className="size-4 text-sky-600" />
                        Source Slack context
                      </div>
                      <p className="mt-3 text-sm text-slate-700">{result.context.messageCount} grounded messages from {result.context.channelNames.join(", ") || "the current Slack workspace"}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">Context source: {result.context.source}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <h4 className="text-sm font-medium text-slate-950">Attendees</h4>
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      {plan.attendees.length ? (
                        plan.attendees.map((attendee) => (
                          <li key={`${attendee.displayName}-${attendee.slackUserId ?? attendee.source}`}>
                            <span className="font-medium text-slate-800">{attendee.displayName}</span>
                            <span className="ml-2 text-slate-400">({attendee.source})</span>
                            {attendee.email ? <span className="ml-2 text-slate-500">{attendee.email}</span> : null}
                          </li>
                        ))
                      ) : (
                        <li className="text-slate-500">No attendees have been resolved yet.</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <h4 className="text-sm font-medium text-slate-950">Missing information</h4>
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      {plan.missingInformation.length ? (
                        plan.missingInformation.map((entry) => <li key={entry}>- {entry}</li>)
                      ) : (
                        <li className="text-slate-500">Nothing essential is missing from the current draft.</li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <h4 className="text-sm font-medium text-slate-950">Agenda items</h4>
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      {plan.agendaItems.length ? (
                        plan.agendaItems.map((item) => <li key={item}>- {item}</li>)
                      ) : (
                        <li className="text-slate-500">No agenda items were drafted yet.</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <h4 className="text-sm font-medium text-slate-950">Action items</h4>
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      {plan.actionItems.length ? (
                        plan.actionItems.map((item) => <li key={item}>- {item}</li>)
                      ) : (
                        <li className="text-slate-500">No follow-up action items were extracted.</li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <h4 className="text-sm font-medium text-slate-950">Grounded Slack evidence</h4>
                  <div className="mt-3 space-y-3 text-sm text-slate-600">
                    {plan.sourceMessages.length ? (
                      plan.sourceMessages.map((message) => (
                        <article key={message.messageId} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.16em] text-slate-400">
                            <span>{message.authorDisplayName} in #{message.channelName}</span>
                            <span>{message.timestamp}</span>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-slate-700">{message.excerpt}</p>
                        </article>
                      ))
                    ) : (
                      <p className="text-slate-500">No supporting messages were captured.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                    <ShieldCheck className="size-4 text-violet-600" />
                    Preflight readiness
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-700">{preflight?.summary}</p>
                  <div className="mt-4 space-y-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Blockers</p>
                      <ul className="mt-2 space-y-2 text-sm text-slate-600">
                        {preflight?.blockers.length ? (
                          preflight.blockers.map((entry) => <li key={entry}>- {entry}</li>)
                        ) : (
                          <li className="text-emerald-700">- No blockers detected for the currently available path.</li>
                        )}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Warnings</p>
                      <ul className="mt-2 space-y-2 text-sm text-slate-600">
                        {preflight?.warnings.length ? (
                          preflight.warnings.map((entry) => <li key={entry}>- {entry}</li>)
                        ) : (
                          <li className="text-slate-500">- No warnings right now.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                    <LockKeyhole className="size-4 text-violet-600" />
                    Civic-scoped permissions
                  </div>
                  <p className="mt-3 text-sm text-slate-700">{formatMode(result.permissionStatus.mode)}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">Run id: {result.runId}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{result.permissionStatus.note ?? "Permissions are ready for inspection."}</p>
                  <div className="mt-4 grid gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Requested</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {result.permissionStatus.requestedPermissionDetails.length ? (
                          result.permissionStatus.requestedPermissionDetails.map((permission) => (
                            <Badge key={permission.id} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">{permission.label}</Badge>
                          ))
                        ) : (
                          <span className="text-sm text-slate-500">No permissions requested.</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Missing</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {result.permissionStatus.missingPermissions.length ? (
                          result.permissionStatus.requestedPermissionDetails
                            .filter((permission) => result.permissionStatus.missingPermissions.includes(permission.id))
                            .map((permission) => (
                              <Badge key={permission.id} className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs text-rose-700">{permission.label}</Badge>
                            ))
                        ) : (
                          <span className="text-sm text-emerald-700">Nothing missing.</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!user ? (
                      <Button type="button" variant="outline" className="rounded-xl" onClick={() => signIn()}>Sign in with Civic</Button>
                    ) : result.permissionStatus.requestAccessUrl ? (
                      <Button type="button" asChild variant="outline" className="rounded-xl">
                        <a href={result.permissionStatus.requestAccessUrl} target="_blank" rel="noreferrer">{result.permissionStatus.requestAccessLabel ?? "Grant access with Civic"}</a>
                      </Button>
                    ) : (
                      <Button type="button" variant="outline" className="rounded-xl" disabled>Grant access with Civic</Button>
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                    <Link2 className="size-4 text-sky-600" />
                    Google account readiness
                  </div>
                  <p className="mt-3 text-sm text-slate-700">
                    {googleStatus ? formatGoogleMode(googleStatus.mode) : "Unknown"}
                    {googleStatus?.email ? ` - ${googleStatus.email}` : ""}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{googleStatus?.note ?? "Google readiness has not been evaluated yet."}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {googleStatus?.grantedScopes.length ? (
                      googleStatus.grantedScopes.map((scope) => (
                        <Badge key={scope} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">{scope}</Badge>
                      ))
                    ) : (
                      <span className="text-sm text-slate-500">No Google scopes granted yet.</span>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!user ? (
                      <Button type="button" variant="outline" className="rounded-xl" onClick={() => signIn()}>Sign in with Civic</Button>
                    ) : googleStatus?.connectUrl ? (
                      <Button type="button" asChild variant="outline" className="rounded-xl">
                        <a href={googleStatus.connectUrl}>{googleStatus.connectLabel ?? "Connect Google account"}</a>
                      </Button>
                    ) : (
                      <Button type="button" variant="outline" className="rounded-xl" disabled>Google ready</Button>
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    Action controls
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    The agent has proposed actions, but you remain in control. Approve the workflow to run the currently available steps, or run individual steps with the scoped permissions shown below.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button type="button" className="rounded-xl border border-slate-950 bg-slate-950 text-white" disabled={Boolean(approveDisabledReason) || Boolean(pendingWorkflowAction) || Boolean(pendingToolName)} onClick={() => onRunWorkflow("approve_and_run")}>
                      {pendingWorkflowAction === "approve_and_run" ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                      Approve and run
                    </Button>
                    <Button type="button" variant="outline" className="rounded-xl" disabled={Boolean(retryDisabledReason) || Boolean(pendingWorkflowAction) || Boolean(pendingToolName)} onClick={() => onRunWorkflow("retry_failed")}>
                      {pendingWorkflowAction === "retry_failed" ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                      Retry failed step
                    </Button>
                    <Button type="button" variant="outline" className="rounded-xl" disabled={isLoading || Boolean(pendingWorkflowAction) || Boolean(pendingToolName)} onClick={onRecheckReadiness}>
                      <RefreshCw className="size-4" />
                      Re-check readiness
                    </Button>
                    <Button type="button" variant="outline" className="rounded-xl" disabled={Boolean(pendingWorkflowAction) || Boolean(pendingToolName)} onClick={onResetWorkflow}>
                      <RotateCcw className="size-4" />
                      Reset workflow
                    </Button>
                  </div>
                  <div className="mt-3 space-y-2 text-sm text-slate-500">
                    <p>{approveDisabledReason ?? "Approve and run will create the event first, then create the draft if both steps are ready."}</p>
                    <p>{retryDisabledReason ?? "Retry only reruns failed steps and leaves successful outputs in place."}</p>
                    <p>Email send remains a separate, explicit action even when the workflow is otherwise ready.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                <CalendarDays className="size-4 text-sky-600" />
                Requested actions and execution controls
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {result.nextActions.length ? (
                  result.nextActions.map((action) => {
                    const badge = formatActionStatus(action.status);
                    const disabled = pendingToolName === action.toolName || action.status !== "available" || Boolean(pendingWorkflowAction);
                    return (
                      <article key={action.toolName} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-slate-900">{action.label}</div>
                            <p className="mt-1 text-sm leading-6 text-slate-500">{action.description}</p>
                          </div>
                          <Badge className={badge.className}>{badge.label}</Badge>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-slate-600">{getActionIntentLabel(action.toolName as MeetingToolExecutionRequest["toolName"] )}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {action.requiredPermissions.map((permission) => (
                            <Badge key={permission} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">{permission}</Badge>
                          ))}
                          {action.missingGoogleScopes.map((scope) => (
                            <Badge key={scope} className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs text-amber-700">{scope}</Badge>
                          ))}
                        </div>
                        <p className="mt-3 text-sm leading-6 text-slate-500">{summarizeBlockedReasons(action.blockedReasons)}</p>
                        <Button type="button" variant={action.status === "available" ? "default" : "outline"} className="mt-4 rounded-xl" onClick={() => onRunTool(action.toolName as MeetingToolExecutionRequest["toolName"])} disabled={disabled}>
                          {pendingToolName === action.toolName ? (
                            <LoaderCircle className="size-4 animate-spin" />
                          ) : action.toolName === "createCalendarEvent" ? (
                            <CalendarDays className="size-4" />
                          ) : action.toolName === "draftAgendaEmail" ? (
                            <Mail className="size-4" />
                          ) : (
                            <MailCheck className="size-4" />
                          )}
                          {formatActionButtonLabel(action.toolName as MeetingToolExecutionRequest["toolName"])}
                        </Button>
                      </article>
                    );
                  })
                ) : (
                  <p className="text-sm text-slate-500">No follow-on actions are recommended for this plan.</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                <ShieldCheck className="size-4 text-violet-600" />
                Execution timeline
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Every stage is explicit: what was detected, what was checked, what ran, what was skipped, and what still needs attention.
              </p>
              <div className="mt-5">
                <MeetingWorkflowTimeline stages={timeline} />
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Final outputs
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                These provider outputs are shown exactly as they completed. Partial results remain visible so you can decide what to retry next.
              </p>
              <div className="mt-5">
                <MeetingOutputCards executionState={visibleExecutionState} />
              </div>
            </div>

            {showWorkflowDebug && workflowRun && result ? (
              <MeetingWorkflowDebug
                run={workflowRun}
                planResult={result}
                toolResult={toolResult}
                workflowResult={workflowResult}
              />
            ) : null}

            <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 text-sm text-sky-900">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4" />
                Trust and transparency
              </div>
              <p className="mt-2 leading-6">
                The agent detected a scheduling request from Slack and proposed a workflow. Nothing executes until you approve an available step. Calendar creation, draft creation, and email send remain separately inspectable and separately permissioned.
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
















