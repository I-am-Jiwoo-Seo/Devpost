import { z } from "zod";

import type {
  CalendarEventExecutionResult,
  GmailDraftExecutionResult,
  GmailSendExecutionResult,
  MeetingExecutionState,
  MeetingPlanResponse,
  MeetingToolExecutionResponse,
  SlackPostExecutionResult,
} from "@/lib/agents/schemas/meeting-plan";
import type { DemoScenarioId } from "@/lib/demo/mode";
import type { AgentPermissionId } from "@/lib/permissions/permissions";

export const demoScenarioIdSchema = z.enum([
  "happy_path",
  "clarification_case",
  "permission_blocked",
  "partial_success_case",
]);

export const demoScenarioSummarySchema = z
  .object({
    id: demoScenarioIdSchema,
    label: z.string(),
    shortLabel: z.string(),
    description: z.string(),
    fixtureId: z.enum([
      "obvious_meeting_request",
      "needs_clarification",
      "no_action",
    ]),
    simulated: z.boolean(),
  })
  .strict();

export type DemoScenarioSummary = z.infer<typeof demoScenarioSummarySchema>;

const DEMO_EMAILS = [
  "jiwoo@example.com",
  "abdulrahman@example.com",
  "mina@example.com",
];

export const demoScenarios: readonly DemoScenarioSummary[] = [
  {
    id: "happy_path",
    label: "Run happy path",
    shortLabel: "Happy path",
    description:
      "Shows the polished end-to-end flow with a meeting detected, approved, event created, Meet attached, and Gmail draft prepared.",
    fixtureId: "obvious_meeting_request",
    simulated: true,
  },
  {
    id: "clarification_case",
    label: "Run clarification case",
    shortLabel: "Needs clarification",
    description:
      "Shows a realistic Slack thread where the agent detects meeting intent but correctly holds back because the plan is underspecified.",
    fixtureId: "needs_clarification",
    simulated: false,
  },
  {
    id: "permission_blocked",
    label: "Run missing permission case",
    shortLabel: "Permission blocked",
    description:
      "Shows the agent blocked by scoped Civic permissions before any sensitive Google action can run.",
    fixtureId: "obvious_meeting_request",
    simulated: true,
  },
  {
    id: "partial_success_case",
    label: "Run partial success case",
    shortLabel: "Partial success",
    description:
      "Shows the event created successfully while one downstream step stays incomplete, which is useful if judges ask about resilience.",
    fixtureId: "obvious_meeting_request",
    simulated: true,
  },
] as const;

export function listDemoScenarios() {
  return demoScenarios;
}

export function getDemoScenario(id: DemoScenarioId) {
  return demoScenarios.find((scenario) => scenario.id === id) ?? null;
}

export function getDemoScenarioMetadata(scenarioId: DemoScenarioId | null) {
  const scenario = scenarioId ? getDemoScenario(scenarioId) : null;

  return {
    scenarioId,
    label: scenario?.label ?? null,
    simulated: Boolean(scenario?.simulated),
    note: scenario
      ? `${scenario.label} is running in demo mode${scenario.simulated ? " with simulated provider outputs." : "."}`
      : null,
  };
}

function withGrantedPermissions(
  result: MeetingPlanResponse,
  grantedPermissions: AgentPermissionId[],
  note: string
): MeetingPlanResponse {
  const requested = result.permissionStatus.requestedPermissionDetails.map(
    (permission) => permission.id
  );
  const granted = requested.filter((permission) =>
    grantedPermissions.includes(permission)
  );
  const missing = requested.filter((permission) => !granted.includes(permission));

  return {
    ...result,
    permissionStatus: {
      ...result.permissionStatus,
      mode: "dev_fallback",
      grantedPermissions: granted,
      missingPermissions: missing,
      executableTools: result.nextActions
        .filter((action) =>
          action.requiredPermissions.every((permission) => granted.includes(permission))
        )
        .map((action) => action.toolName),
      blockedTools: result.nextActions
        .filter((action) =>
          action.requiredPermissions.some((permission) => !granted.includes(permission))
        )
        .map((action) => action.toolName),
      note,
    },
    nextActions: result.nextActions.map((action) => {
      const actionMissing = action.requiredPermissions.filter(
        (permission) => !granted.includes(permission)
      );

      if (!action.requiredPermissions.length) {
        return action;
      }

      return {
        ...action,
        grantedPermissions: action.requiredPermissions.filter((permission) =>
          granted.includes(permission)
        ),
        missingPermissions: actionMissing,
        status: actionMissing.length ? "blocked_permission" : "available",
        blockedReasons: actionMissing.length ? ["missing_civic_permission"] : [],
      };
    }),
  };
}

function withConnectedGoogle(
  result: MeetingPlanResponse,
  note: string
): MeetingPlanResponse {
  const grantedScopes = Array.from(
    new Set(result.nextActions.flatMap((action) => action.requiredGoogleScopes))
  );

  return {
    ...result,
    googleStatus: {
      ...result.googleStatus,
      mode: "configured",
      configured: true,
      connected: true,
      tokenReady: true,
      tokenStatus: "ready",
      email: "demo.presenter@altermind.ai",
      subject: "demo-google-subject",
      grantedScopes,
      missingScopes: [],
      hasRefreshToken: true,
      note,
      connectUrl: null,
      connectLabel: null,
      capabilities: result.googleStatus.capabilities.map((capability) => ({
        ...capability,
        grantedScopes: capability.requiredScopes,
        missingScopes: [],
        ready: true,
        reason: "ready",
      })),
    },
    nextActions: result.nextActions.map((action) => ({
      ...action,
      grantedGoogleScopes: action.requiredGoogleScopes,
      missingGoogleScopes: [],
      status:
        action.status === "blocked_google_configuration" ||
        action.status === "blocked_google_connection" ||
        action.status === "blocked_google_scope"
          ? action.missingPermissions.length
            ? "blocked_permission"
            : "available"
          : action.status,
      blockedReasons: action.blockedReasons.filter(
        (reason) =>
          reason !== "google_not_configured" &&
          reason !== "google_not_connected" &&
          reason !== "missing_google_scope"
      ),
    })),
  };
}

export function applyDemoScenarioToPlan(
  result: MeetingPlanResponse,
  scenarioId: DemoScenarioId
): MeetingPlanResponse {
  switch (scenarioId) {
    case "clarification_case":
      return {
        ...result,
        permissionStatus: {
          ...result.permissionStatus,
          note: "Demo mode is showing the clarification path. No execution should happen yet.",
        },
        googleStatus: {
          ...result.googleStatus,
          note: "Demo mode is showing a clarification-first path, so Google execution is intentionally not the focus.",
        },
      };
    case "permission_blocked":
      return withConnectedGoogle(
        withGrantedPermissions(
          result,
          [],
          "Demo mode is showing the permission-blocked path. Civic access has not been granted for the requested actions."
        ),
        "Demo mode is keeping Google ready so the blocker is clearly shown as a permission issue, not an integration issue."
      );
    case "partial_success_case":
      return withConnectedGoogle(
        withGrantedPermissions(
          result,
          [
            "google.calendar.create_event",
            "gmail.compose_draft",
            "gmail.send_email",
          ],
          "Demo mode is pre-granting the requested permissions so the partial-success path is easy to present."
        ),
        "Demo mode is using a connected Google account snapshot so the workflow can move directly into execution."
      );
    case "happy_path":
    default:
      return withConnectedGoogle(
        withGrantedPermissions(
          result,
          [
            "google.calendar.create_event",
            "gmail.compose_draft",
            "gmail.send_email",
          ],
          "Demo mode is pre-granting the requested permissions so the happy path can run end to end without setup friction."
        ),
        "Demo mode is using a connected Google account snapshot so the workflow can demonstrate real outputs even if live providers are unavailable."
      );
  }
}

export function getDemoScenarioExecutionState(
  scenarioId: DemoScenarioId
): MeetingExecutionState {
  const calendarBase: CalendarEventExecutionResult = {
    status: "executed",
    note:
      "Demo mode simulated a Calendar event on the presenter's primary calendar.",
    eventId: "demo-event-123",
    htmlLink: "https://calendar.google.com/calendar/event?eid=demo-event-123",
    meetLink: "https://meet.google.com/demo-altermind",
    meetLinkStatus: "created",
    attendees: DEMO_EMAILS.map((email) => ({
      email,
      displayName: null,
    })),
    calendarId: "primary",
  };

  const draftBase: GmailDraftExecutionResult = {
    status: "executed",
    note:
      "Demo mode simulated a Gmail draft containing the agenda and Google Meet link.",
    draftId: "demo-draft-123",
    messageId: "demo-message-123",
    threadId: "demo-thread-123",
    recipients: DEMO_EMAILS,
    subject: "AI Encode 2026 sync agenda",
  };

  const sendBase: GmailSendExecutionResult = {
    status: "executed",
    note:
      "Demo mode simulated sending the agenda email after explicit approval.",
    messageId: "demo-sent-123",
    threadId: "demo-thread-123",
    recipients: DEMO_EMAILS,
    subject: "AI Encode 2026 sync agenda",
    sentFromDraftId: "demo-draft-123",
  };
  const slackPostBase: SlackPostExecutionResult = {
    status: "executed",
    note: "Demo mode simulated posting the meeting link back into the originating Slack channel.",
    channelId: "C0AMZPT2B5L",
    messageTs: "1740000000.123456",
  };

  switch (scenarioId) {
    case "partial_success_case":
      return {
        calendarEvent: {
          ...calendarBase,
          status: "partial_success",
          note:
            "Demo mode simulated the event successfully, but left Google Meet missing to show the partial-success path honestly.",
          meetLink: null,
          meetLinkStatus: "missing",
        },
        gmailDraft: draftBase,
        gmailSend: null,
        slackPost: slackPostBase,
      };
    case "happy_path":
      return {
        calendarEvent: calendarBase,
        gmailDraft: draftBase,
        gmailSend: sendBase,
        slackPost: slackPostBase,
      };
    default:
      return {
        calendarEvent: null,
        gmailDraft: null,
        gmailSend: null,
        slackPost: null,
      };
  }
}

export function getDemoScenarioToolResult(input: {
  scenarioId: DemoScenarioId;
  runId: string;
  toolName: "createCalendarEvent" | "draftAgendaEmail" | "sendAgendaEmail";
  executionState: MeetingExecutionState;
}): MeetingToolExecutionResponse | null {
  if (input.scenarioId === "clarification_case") {
    return null;
  }

  if (input.scenarioId === "permission_blocked") {
    const missingPermission: AgentPermissionId =
      input.toolName === "createCalendarEvent"
        ? "google.calendar.create_event"
        : input.toolName === "draftAgendaEmail"
          ? "gmail.compose_draft"
          : "gmail.send_email";

    return {
      runId: input.runId,
      durationMs: 30,
      demo: {
        enabled: true,
        scenarioId: input.scenarioId,
        label: getDemoScenario(input.scenarioId)?.label ?? null,
        simulated: true,
        note: "Demo mode is intentionally blocking this step to show the scoped-permission experience.",
      },
      toolName: input.toolName,
      status: "blocked",
      mocked: false,
      note: "Demo mode blocked this action because Civic-scoped access has not been granted.",
      permissionStatus: {
        mode: "dev_fallback",
        requestedPermissions: [missingPermission],
        grantedPermissions: [],
        missingPermissions: [missingPermission],
        requestedPermissionDetails: [missingPermission].map((permission) => ({
          id: permission,
          label:
            permission === "google.calendar.create_event"
              ? "Create calendar events"
              : permission === "gmail.compose_draft"
                ? "Draft agenda emails"
                : "Send emails",
          description:
            permission === "google.calendar.create_event"
              ? "Allow the agent to create calendar events for confirmed meeting plans."
              : permission === "gmail.compose_draft"
                ? "Allow the agent to prepare agenda or clarification email drafts without sending them."
                : "Allow the agent to send agenda or follow-up emails on the user's behalf.",
          riskLevel: permission === "gmail.send_email" ? "high" : permission === "gmail.compose_draft" ? "low" : "medium",
          category: permission.startsWith("google.calendar") ? "google_calendar" : "gmail",
          tools: [input.toolName],
        })),
        executableTools: [],
        blockedTools: [input.toolName],
        note: "Demo mode is showing a permission-blocked path.",
        requestAccessAvailable: false,
        requestAccessLabel: null,
        requestAccessUrl: null,
      },
      googleStatus: {
        mode: "configured",
        configured: true,
        connected: true,
        tokenReady: true,
        tokenStatus: "ready",
        email: "demo.presenter@altermind.ai",
        subject: "demo-google-subject",
        grantedScopes: [],
        requestedScopes: [],
        missingScopes: [],
        hasRefreshToken: true,
        note: "Google is intentionally ready so the permission blocker is obvious.",
        connectUrl: null,
        connectLabel: null,
        capabilities: [],
      },
      missingPermissions: [missingPermission],
      blockedReasons: ["missing_civic_permission"],
      executionState: input.executionState,
    };
  }

  const state = getDemoScenarioExecutionState(input.scenarioId);
  const nextExecutionState: MeetingExecutionState =
    input.toolName === "createCalendarEvent"
      ? {
          ...input.executionState,
          calendarEvent: state.calendarEvent,
        }
      : input.toolName === "draftAgendaEmail"
        ? {
            ...input.executionState,
            gmailDraft: state.gmailDraft,
          }
        : {
            ...input.executionState,
            gmailSend: state.gmailSend,
          };
  const status =
    input.toolName === "createCalendarEvent"
      ? state.calendarEvent?.status ?? "failed"
      : input.toolName === "draftAgendaEmail"
        ? state.gmailDraft?.status ?? "failed"
        : state.gmailSend?.status ?? "failed";

  return {
    runId: input.runId,
    durationMs: 60,
    demo: {
      enabled: true,
      scenarioId: input.scenarioId,
      label: getDemoScenario(input.scenarioId)?.label ?? null,
      simulated: true,
      note: "Demo mode simulated this provider step for a reliable presentation path.",
    },
    toolName: input.toolName,
    status:
      status === "partial_success" || status === "failed" ? status : "executed",
    mocked: false,
    note:
      input.toolName === "createCalendarEvent"
        ? state.calendarEvent?.note ??
          "Demo mode simulated creating the Calendar event."
        : input.toolName === "draftAgendaEmail"
          ? state.gmailDraft?.note ??
            "Demo mode simulated creating the Gmail draft."
          : state.gmailSend?.note ??
            "Demo mode simulated sending the email.",
    permissionStatus: {
      mode: "dev_fallback",
      requestedPermissions: [],
      grantedPermissions: [],
      missingPermissions: [],
      requestedPermissionDetails: [],
      executableTools: [input.toolName],
      blockedTools: [],
      note: "Demo mode pre-granted the scoped permissions for this presentation path.",
      requestAccessAvailable: false,
      requestAccessLabel: null,
      requestAccessUrl: null,
    },
    googleStatus: {
      mode: "configured",
      configured: true,
      connected: true,
      tokenReady: true,
      tokenStatus: "ready",
      email: "demo.presenter@altermind.ai",
      subject: "demo-google-subject",
      grantedScopes: [],
      requestedScopes: [],
      missingScopes: [],
      hasRefreshToken: true,
      note: "Demo mode used a simulated Google account snapshot.",
      connectUrl: null,
      connectLabel: null,
      capabilities: [],
    },
    missingPermissions: [],
    blockedReasons: [],
    executionState: nextExecutionState,
  };
}
