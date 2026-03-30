import "server-only";

import { z } from "zod";

import {
  getBoardPermissionState,
  normalizeBoardPermissionPolicy,
  resolveBoardPermissionRuntime,
  type BoardPermissionAction,
} from "@/lib/boards/permission-policy";
import { logProviderAction } from "@/lib/audit/logging";
import { callCivicTool, listCivicTools, type CivicMcpCallResult } from "@/lib/civic/mcp-client";
import { resolveCivicToolName } from "@/lib/civic/tool-mapping";
import { getOptionalCivicMcpEnv } from "@/lib/env";
import { getWorkspaceContextByWorkspaceId } from "@/lib/repositories/context";
import { getWorkspaceByRouteKey } from "@/lib/repositories/workspaces";

export const civicExecutionActorSchema = z
  .object({
    type: z.enum(["user", "agent", "system"]),
    id: z.string().trim().optional(),
  })
  .strict();

export const civicExecutionRequestSchema = z
  .object({
    boardId: z.string().trim(),
    workspaceId: z.string().trim().optional(),
    action: z.enum([
      "read_channel_messages",
      "access_channel_history",
      "draft_channel_message",
      "send_channel_message",
      "create_calendar_event",
      "create_meeting_request",
      "draft_email",
      "send_email",
      "use_external_tools",
      "execute_direct_action",
    ]),
    tool: z.string().trim(),
    input: z.record(z.string(), z.unknown()),
    actor: civicExecutionActorSchema.optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export const civicExecutionResultSchema = z
  .object({
    ok: z.boolean(),
    blockedByPermission: z.boolean().optional(),
    blockedBySuggestOnly: z.boolean().optional(),
    unavailable: z.boolean().optional(),
    authorizationRequired: z.boolean().optional(),
    error: z.string().nullable().optional(),
    resolvedToolName: z.string().nullable().optional(),
    data: z.unknown().optional(),
    summary: z.string().nullable().optional(),
    authorizationUrl: z.string().nullable().optional(),
    continueJobId: z.string().nullable().optional(),
  })
  .strict();

export type CivicExecutionRequest = z.infer<typeof civicExecutionRequestSchema>;
export type CivicExecutionResult = z.infer<typeof civicExecutionResultSchema>;

function isDirectExternalAction(action: BoardPermissionAction) {
  return [
    "send_channel_message",
    "create_calendar_event",
    "create_meeting_request",
    "draft_email",
    "send_email",
    "use_external_tools",
    "execute_direct_action",
  ].includes(action);
}

function summarizeResult(result: CivicMcpCallResult) {
  return result.textContent.find((text) => text.trim().length) ?? null;
}

function getPermissionDecision(
  action: BoardPermissionAction,
  state: ReturnType<typeof getBoardPermissionState>
) {
  if (state.suggestOnlyMode && isDirectExternalAction(action)) {
    return {
      allowed: false,
      suggestOnly: true,
      message:
        "This board is in suggest-only mode, so live execution is blocked until direct actions are enabled.",
    };
  }

  const allowed = (() => {
    switch (action) {
      case "read_channel_messages":
        return state.canReadMessages;
      case "access_channel_history":
        return state.canAccessHistory;
      case "draft_channel_message":
        return state.canDraftChannelMessages;
      case "send_channel_message":
        return state.canSendChannelMessages;
      case "create_calendar_event":
        return state.canCreateCalendarEvents;
      case "draft_email":
        return state.canDraftEmails;
      case "send_email":
        return state.canSendEmails;
      case "create_meeting_request":
        return state.canCreateMeetingRequests;
      case "use_external_tools":
        return state.canUseExternalTools;
      case "execute_direct_action":
        return state.canExecuteDirectly;
      default:
        return false;
    }
  })();

  return {
    allowed,
    suggestOnly: false,
    message: allowed ? null : "This board's permission policy blocks that action.",
  };
}

export async function executeBoardActionViaCivic(
  rawInput: CivicExecutionRequest
): Promise<CivicExecutionResult> {
  const input = civicExecutionRequestSchema.parse(rawInput);
  const workspace = await getWorkspaceByRouteKey(input.boardId);

  if (!workspace) {
    return civicExecutionResultSchema.parse({
      ok: false,
      error: `Board ${input.boardId} could not be resolved.`,
      resolvedToolName: null,
    });
  }

  const context = await getWorkspaceContextByWorkspaceId(workspace.id);
  const policy = normalizeBoardPermissionPolicy(context?.permissionPolicy);
  const civic = getOptionalCivicMcpEnv();
  const runtime = resolveBoardPermissionRuntime({
    policy,
    globalMcpUrl: civic.CIVIC_MCP_URL,
    hasCivicToken: Boolean(civic.CIVIC_TOKEN),
  });
  const permissionState = getBoardPermissionState(policy);
  const permissionDecision = getPermissionDecision(input.action, permissionState);

  if (!permissionDecision.allowed) {
    logProviderAction(
      "civic_execution_blocked",
      {
        boardId: workspace.id,
        routeKey: input.boardId,
        action: input.action,
        tool: input.tool,
        actorId: input.actor?.id ?? null,
        reason: permissionDecision.suggestOnly ? "suggest_only" : "board_policy",
      },
      "warn"
    );

    return civicExecutionResultSchema.parse({
      ok: false,
      blockedByPermission: true,
      blockedBySuggestOnly: permissionDecision.suggestOnly,
      error: permissionDecision.message,
      resolvedToolName: null,
    });
  }

  if (isDirectExternalAction(input.action) && !permissionState.canUseExternalTools) {
    return civicExecutionResultSchema.parse({
      ok: false,
      blockedByPermission: true,
      error: "This board is configured to prevent external tool usage for live actions.",
      resolvedToolName: null,
    });
  }

  if (isDirectExternalAction(input.action) && !permissionState.canExecuteDirectly) {
    return civicExecutionResultSchema.parse({
      ok: false,
      blockedByPermission: true,
      blockedBySuggestOnly: permissionState.suggestOnlyMode,
      error:
        permissionState.suggestOnlyMode
          ? "This board is in suggest-only mode, so live execution is blocked until direct actions are enabled."
          : "This board is configured to prevent the agent from executing live actions directly.",
      resolvedToolName: null,
    });
  }

  if (!runtime.isConfigured || !runtime.effectiveMcpUrl) {
    return civicExecutionResultSchema.parse({
      ok: false,
      unavailable: true,
      error:
        "Civic MCP is not configured for this board. Add a board MCP override or set CIVIC_MCP_URL on the server.",
      resolvedToolName: null,
    });
  }

  if (!runtime.hasCivicToken) {
    return civicExecutionResultSchema.parse({
      ok: false,
      unavailable: true,
      error:
        "Civic MCP is configured, but the server-side Civic token is missing.",
      resolvedToolName: null,
    });
  }

  const tools = await listCivicTools({
    mcpUrl: runtime.effectiveMcpUrl,
  });
  const resolvedToolName =
    input.action === "use_external_tools" || input.action === "execute_direct_action"
      ? null
      : resolveCivicToolName(input.action, tools, input.tool);

  if (!resolvedToolName) {
    return civicExecutionResultSchema.parse({
      ok: false,
      error: `No Civic MCP tool is currently available for ${input.action}.`,
      resolvedToolName: null,
    });
  }

  logProviderAction("civic_execution_attempted", {
    boardId: workspace.id,
    routeKey: input.boardId,
    action: input.action,
    tool: resolvedToolName,
    actorId: input.actor?.id ?? null,
    metadata: input.metadata ?? null,
  });

  const result = await callCivicTool({
    mcpUrl: runtime.effectiveMcpUrl,
    toolName: resolvedToolName,
    args: input.input,
    metadata: {
      boardId: workspace.id,
      action: input.action,
      ...(input.metadata ?? {}),
    },
  });

  if (result.authorization) {
    logProviderAction(
      "civic_execution_authorization_required",
      {
        boardId: workspace.id,
        routeKey: input.boardId,
        action: input.action,
        tool: resolvedToolName,
        actorId: input.actor?.id ?? null,
        provider: result.authorization.provider,
      },
      "warn"
    );

    return civicExecutionResultSchema.parse({
      ok: false,
      authorizationRequired: true,
      error:
        "User authorization is still required in Civic before this action can continue.",
      resolvedToolName,
      authorizationUrl: result.authorization.authorizationUrl,
      continueJobId: result.authorization.continueJobId,
      summary: summarizeResult(result),
      data: result,
    });
  }

  if (result.isError) {
    logProviderAction(
      "civic_execution_failed",
      {
        boardId: workspace.id,
        routeKey: input.boardId,
        action: input.action,
        tool: resolvedToolName,
        actorId: input.actor?.id ?? null,
        summary: summarizeResult(result),
      },
      "error"
    );

    return civicExecutionResultSchema.parse({
      ok: false,
      error:
        summarizeResult(result) ??
        "Civic MCP returned an error for this action.",
      resolvedToolName,
      summary: summarizeResult(result),
      data: result,
    });
  }

  logProviderAction("civic_execution_succeeded", {
    boardId: workspace.id,
    routeKey: input.boardId,
    action: input.action,
    tool: resolvedToolName,
    actorId: input.actor?.id ?? null,
    summary: summarizeResult(result),
  });

  return civicExecutionResultSchema.parse({
    ok: true,
    resolvedToolName,
    summary: summarizeResult(result),
    data: result,
  });
}
