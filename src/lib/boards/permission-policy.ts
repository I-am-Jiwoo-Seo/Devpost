import { z } from "zod";

export const boardPermissionProviderSchema = z.enum(["civic"]);

export const boardChannelPermissionsSchema = z
  .object({
    canReadMessages: z.boolean(),
    canSendMessages: z.boolean(),
    canDraftMessages: z.boolean(),
    canAccessHistory: z.boolean(),
  })
  .strict();

export const boardProductivityPermissionsSchema = z
  .object({
    canCreateCalendarEvents: z.boolean(),
    canDraftEmails: z.boolean(),
    canSendEmails: z.boolean(),
    canCreateMeetingRequests: z.boolean(),
  })
  .strict();

export const boardAgentPermissionsSchema = z
  .object({
    canUseExternalTools: z.boolean(),
    canExecuteActionsDirectly: z.boolean(),
    suggestOnlyMode: z.boolean(),
  })
  .strict();

export const boardPermissionPolicySchema = z
  .object({
    provider: boardPermissionProviderSchema,
    mcpUrl: z.string().trim().url().nullable(),
    channelPermissions: boardChannelPermissionsSchema,
    productivityPermissions: boardProductivityPermissionsSchema,
    agentPermissions: boardAgentPermissionsSchema,
  })
  .strict();

export const boardPermissionPolicyInputSchema = z
  .object({
    provider: boardPermissionProviderSchema.optional(),
    mcpUrl: z.union([z.string(), z.null()]).optional(),
    channelPermissions: boardChannelPermissionsSchema.partial().optional(),
    productivityPermissions: boardProductivityPermissionsSchema.partial().optional(),
    agentPermissions: boardAgentPermissionsSchema.partial().optional(),
  })
  .strict();

export const defaultBoardPermissionPolicy = {
  provider: "civic",
  mcpUrl: null,
  channelPermissions: {
    canReadMessages: true,
    canSendMessages: true,
    canDraftMessages: true,
    canAccessHistory: true,
  },
  productivityPermissions: {
    canCreateCalendarEvents: true,
    canDraftEmails: true,
    canSendEmails: true,
    canCreateMeetingRequests: true,
  },
  agentPermissions: {
    canUseExternalTools: true,
    canExecuteActionsDirectly: true,
    suggestOnlyMode: false,
  },
} as const satisfies z.input<typeof boardPermissionPolicySchema>;

export type BoardPermissionPolicy = z.infer<typeof boardPermissionPolicySchema>;

export interface BoardPermissionRuntime {
  effectiveMcpUrl: string | null;
  usingBoardOverride: boolean;
  hasGlobalMcpUrl: boolean;
  hasCivicToken: boolean;
  isConfigured: boolean;
}

export type BoardPermissionAction =
  | "read_channel_messages"
  | "access_channel_history"
  | "draft_channel_message"
  | "send_channel_message"
  | "create_calendar_event"
  | "draft_email"
  | "send_email"
  | "create_meeting_request"
  | "use_external_tools"
  | "execute_direct_action";

function normalizeNullableMcpUrl(value: string | null | undefined) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

export function normalizeBoardPermissionPolicy(
  value: unknown
): BoardPermissionPolicy {
  const parsed = boardPermissionPolicyInputSchema.safeParse(value);

  if (!parsed.success) {
    return boardPermissionPolicySchema.parse(defaultBoardPermissionPolicy);
  }

  return boardPermissionPolicySchema.parse({
    provider: parsed.data.provider ?? defaultBoardPermissionPolicy.provider,
    mcpUrl:
      normalizeNullableMcpUrl(parsed.data.mcpUrl) ??
      defaultBoardPermissionPolicy.mcpUrl,
    channelPermissions: {
      ...defaultBoardPermissionPolicy.channelPermissions,
      ...parsed.data.channelPermissions,
    },
    productivityPermissions: {
      ...defaultBoardPermissionPolicy.productivityPermissions,
      ...parsed.data.productivityPermissions,
    },
    agentPermissions: {
      ...defaultBoardPermissionPolicy.agentPermissions,
      ...parsed.data.agentPermissions,
    },
  });
}

export function resolveBoardPermissionRuntime(input: {
  policy: BoardPermissionPolicy;
  globalMcpUrl: string | null;
  hasCivicToken?: boolean;
}): BoardPermissionRuntime {
  const boardOverride = normalizeNullableMcpUrl(input.policy.mcpUrl);
  const globalMcpUrl = normalizeNullableMcpUrl(input.globalMcpUrl);
  const effectiveMcpUrl = boardOverride ?? globalMcpUrl;

  return {
    effectiveMcpUrl,
    usingBoardOverride: Boolean(boardOverride),
    hasGlobalMcpUrl: Boolean(globalMcpUrl),
    hasCivicToken: Boolean(input.hasCivicToken),
    isConfigured: Boolean(effectiveMcpUrl),
  };
}

export function canBoardPerformAction(
  policy: BoardPermissionPolicy | null | undefined,
  action: BoardPermissionAction
) {
  const effectivePolicy = normalizeBoardPermissionPolicy(policy);
  const { channelPermissions, productivityPermissions, agentPermissions } = effectivePolicy;
  const directExecutionAllowed =
    agentPermissions.canExecuteActionsDirectly && !agentPermissions.suggestOnlyMode;
  const externalToolsAllowed =
    agentPermissions.canUseExternalTools && !agentPermissions.suggestOnlyMode;

  switch (action) {
    case "read_channel_messages":
      return channelPermissions.canReadMessages;
    case "access_channel_history":
      return channelPermissions.canReadMessages && channelPermissions.canAccessHistory;
    case "draft_channel_message":
      return channelPermissions.canDraftMessages;
    case "send_channel_message":
      return (
        channelPermissions.canSendMessages &&
        externalToolsAllowed &&
        directExecutionAllowed
      );
    case "create_calendar_event":
      return (
        productivityPermissions.canCreateCalendarEvents &&
        externalToolsAllowed &&
        directExecutionAllowed
      );
    case "draft_email":
      return (
        productivityPermissions.canDraftEmails &&
        externalToolsAllowed &&
        directExecutionAllowed
      );
    case "send_email":
      return (
        productivityPermissions.canSendEmails &&
        externalToolsAllowed &&
        directExecutionAllowed
      );
    case "create_meeting_request":
      return productivityPermissions.canCreateMeetingRequests;
    case "use_external_tools":
      return externalToolsAllowed;
    case "execute_direct_action":
      return directExecutionAllowed;
    default:
      return false;
  }
}

export function getBoardPermissionState(policy: BoardPermissionPolicy | null | undefined) {
  const effectivePolicy = normalizeBoardPermissionPolicy(policy);
  const suggestOnlyMode = effectivePolicy.agentPermissions.suggestOnlyMode;

  return {
    policy: effectivePolicy,
    suggestOnlyMode,
    canReadMessages: canBoardPerformAction(effectivePolicy, "read_channel_messages"),
    canAccessHistory: canBoardPerformAction(effectivePolicy, "access_channel_history"),
    canDraftChannelMessages: canBoardPerformAction(
      effectivePolicy,
      "draft_channel_message"
    ),
    canSendChannelMessages: canBoardPerformAction(
      effectivePolicy,
      "send_channel_message"
    ),
    canCreateCalendarEvents: canBoardPerformAction(
      effectivePolicy,
      "create_calendar_event"
    ),
    canDraftEmails: canBoardPerformAction(effectivePolicy, "draft_email"),
    canSendEmails: canBoardPerformAction(effectivePolicy, "send_email"),
    canCreateMeetingRequests: canBoardPerformAction(
      effectivePolicy,
      "create_meeting_request"
    ),
    canUseExternalTools: canBoardPerformAction(
      effectivePolicy,
      "use_external_tools"
    ),
    canExecuteDirectly: canBoardPerformAction(
      effectivePolicy,
      "execute_direct_action"
    ),
  };
}


