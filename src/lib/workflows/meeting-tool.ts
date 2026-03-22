import {
  type MeetingExecutionState,
  meetingToolExecutionResponseSchema,
  type MeetingPlan,
  type MeetingToolExecutionResponse,
} from "@/lib/agents/schemas/meeting-plan";
import { getMeetingActionTool, type MeetingActionToolName } from "@/lib/agents/tools/registry";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { googleConnectionStatusSchema } from "@/lib/google/schemas";
import {
  getDemoScenario,
  getDemoScenarioToolResult,
} from "@/lib/demo/workflow-fixtures";
import { getProviderTimeoutMs, isDemoModeEnabled, type DemoScenarioId } from "@/lib/demo/mode";
import { evaluatePermissionSet, toToolDescriptor } from "@/lib/permissions/policy";
import { mapUnknownProviderError, AppProviderError } from "@/lib/providers/errors";
import { logProviderAction } from "@/lib/audit/logging";

function getEmptyExecutionState(): MeetingExecutionState {
  return {
    calendarEvent: null,
    gmailDraft: null,
    gmailSend: null,
    slackPost: null,
  };
}

function mergeExecutionState(
  toolName: MeetingActionToolName,
  currentState: MeetingExecutionState,
  output: unknown
): MeetingExecutionState {
  if (toolName === "createCalendarEvent") {
    return {
      ...currentState,
      calendarEvent: output as MeetingExecutionState["calendarEvent"],
    };
  }

  if (toolName === "draftAgendaEmail") {
    return {
      ...currentState,
      gmailDraft: output as MeetingExecutionState["gmailDraft"],
    };
  }

  return {
    ...currentState,
    gmailSend: output as MeetingExecutionState["gmailSend"],
  };
}

async function withTimeout<T>(promise: Promise<T>, label: string) {
  const timeoutMs = getProviderTimeoutMs();

  return await Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      const timer = setTimeout(() => {
        clearTimeout(timer);
        reject(new Error(`[workflow] ${label} timed out after ${timeoutMs}ms.`));
      }, timeoutMs);
    }),
  ]);
}

export async function executeMeetingToolWithGates(input: {
  runId: string;
  toolName: MeetingActionToolName;
  plan: MeetingPlan;
  workspaceId?: string;
  executionState?: MeetingExecutionState;
  civicUser: CivicWorkflowUser;
  demoScenarioId?: DemoScenarioId | null;
}): Promise<MeetingToolExecutionResponse> {
  const startedAt = Date.now();
  const tool = getMeetingActionTool(input.toolName);
  const descriptor = toToolDescriptor(tool);
  const executionState = input.executionState ?? getEmptyExecutionState();
  const scenario =
    isDemoModeEnabled() && input.demoScenarioId
      ? getDemoScenario(input.demoScenarioId)
      : null;

  if (scenario?.simulated) {
    const demoResult = getDemoScenarioToolResult({
      scenarioId: scenario.id,
      runId: input.runId,
      toolName: input.toolName,
      executionState,
    });

    if (demoResult) {
      return meetingToolExecutionResponseSchema.parse({
        ...demoResult,
        durationMs: Date.now() - startedAt,
      });
    }
  }

  const permissionStatus = evaluatePermissionSet({
    requestedPermissions: descriptor.requiresPermissions,
    grantedPermissions: input.civicUser ? descriptor.requiresPermissions : [],
    mode: input.civicUser ? "civic_live" : "unauthenticated",
    note: input.workspaceId
      ? "Live execution is routed through Civic MCP and constrained by this board's policy."
      : "Live execution is routed through Civic MCP when a board context is present.",
    tools: [descriptor],
  });
  const googleStatus = googleConnectionStatusSchema.parse({
    mode: "configured",
    configured: true,
    connected: true,
    tokenReady: true,
    tokenStatus: "ready",
    email: null,
    subject: null,
    grantedScopes: [],
    requestedScopes: [],
    missingScopes: [],
    hasRefreshToken: false,
    note:
      input.workspaceId
        ? "Live execution is routed through Civic MCP for this board."
        : "Live execution requires a board context so the Civic MCP policy can be enforced.",
    connectUrl: null,
    connectLabel: null,
    capabilities: [],
  });

  let output: unknown;

  try {
    if (!input.workspaceId) {
      throw new AppProviderError({
        code: "board_policy_blocked",
        provider: "board_policy",
        message: `[board-policy] Missing workspaceId for ${tool.name}`,
        userMessage:
          "This action needs a board context before it can run through Civic MCP.",
        statusCode: 400,
      });
    }

    output = await withTimeout<unknown>(
      tool.execute({
        plan: input.plan,
        executionState,
        workspaceId: input.workspaceId,
        actor: input.civicUser,
      } as never) as Promise<unknown>,
      tool.name
    );
  } catch (error) {
    const providerError =
      error instanceof AppProviderError
        ? error
        : error instanceof Error && error.message.includes("timed out")
          ? new AppProviderError({
              code: "provider_timeout",
              provider: "workflow",
              message: error.message,
              userMessage:
                "This provider step timed out. Retry the step without rerunning the successful ones.",
              retryable: true,
              statusCode: 504,
            })
          : mapUnknownProviderError(error, "workflow");

    logProviderAction(
      "meeting_tool_failed",
      {
        runId: input.runId,
        actorId: input.civicUser.id,
        toolName: input.toolName,
        code: providerError.code,
        retryable: providerError.retryable,
        message: providerError.message,
      },
      providerError.retryable ? "warn" : "error"
    );

    return meetingToolExecutionResponseSchema.parse({
      runId: input.runId,
      durationMs: Date.now() - startedAt,
      demo: {
        enabled: isDemoModeEnabled(),
        scenarioId: scenario?.id ?? null,
        label: scenario?.label ?? null,
        simulated: false,
        note: scenario
          ? `${scenario.label} used the real provider path for this step.`
          : null,
      },
      toolName: tool.name,
      status: "failed",
      mocked: Boolean(tool.mocked),
      note: providerError.userMessage,
      permissionStatus,
      googleStatus,
      missingPermissions: [],
      blockedReasons: [],
      executionState,
    });
  }

  const note =
    output && typeof output === "object" && "note" in output && typeof output.note === "string"
      ? output.note
      : `${tool.name} finished without a detailed note.`;
  const status =
    output && typeof output === "object" && "status" in output && typeof output.status === "string"
      ? output.status
      : "executed";
  const nextExecutionState = mergeExecutionState(input.toolName, executionState, output);

  return meetingToolExecutionResponseSchema.parse({
    runId: input.runId,
    durationMs: Date.now() - startedAt,
    demo: {
      enabled: isDemoModeEnabled(),
      scenarioId: scenario?.id ?? null,
      label: scenario?.label ?? null,
      simulated: false,
      note: scenario
        ? `${scenario.label} used the real provider path for this step.`
        : null,
    },
    toolName: tool.name,
    status: status === "partial_success" || status === "failed" ? status : "executed",
    mocked: Boolean(tool.mocked),
    note,
    permissionStatus,
    googleStatus,
    missingPermissions: [],
    blockedReasons: [],
    executionState: nextExecutionState,
  });
}
