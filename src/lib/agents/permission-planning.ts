import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import type { MeetingPlan } from "@/lib/agents/schemas/meeting-plan";
import { getAgentTool, listSensitiveMeetingTools } from "@/lib/agents/tools/registry";
import { googleConnectionStatusSchema } from "@/lib/google/schemas";
import {
  evaluatePermissionSet,
  getRequiredPermissionsForActions,
  toToolDescriptor,
} from "@/lib/permissions/policy";

export function getSuggestedMeetingTools(plan: MeetingPlan) {
  if (plan.intent === "no_action") {
    return [] as const;
  }

  if (plan.intent === "needs_clarification") {
    return [getAgentTool("draftAgendaEmail")] as const;
  }

  return [
    getAgentTool("createCalendarEvent"),
    getAgentTool("draftAgendaEmail"),
    getAgentTool("sendAgendaEmail"),
  ] as const;
}

export async function buildMeetingPermissionReadiness(
  plan: MeetingPlan,
  user?: CivicWorkflowUser | null,
  options?: {
    returnTo?: string | null;
    workspaceId?: string | null;
  }
) {
  const tools = getSuggestedMeetingTools(plan).map((tool) => toToolDescriptor(tool));
  const requestedPermissions = getRequiredPermissionsForActions(tools);
  const permissionStatus = evaluatePermissionSet({
    requestedPermissions,
    grantedPermissions: requestedPermissions,
    mode: "civic_live",
    note: options?.workspaceId
      ? "Live tool access is resolved at execution time through Civic MCP and this board's permission policy."
      : "Live tool access is resolved at execution time through Civic MCP.",
    tools,
  });
  const googleStatus = googleConnectionStatusSchema.parse({
    mode: "configured",
    configured: true,
    connected: Boolean(user),
    tokenReady: Boolean(user),
    tokenStatus: user ? "ready" : "unknown",
    email: null,
    subject: user?.id ?? null,
    grantedScopes: [],
    requestedScopes: [],
    missingScopes: [],
    hasRefreshToken: false,
    note: user
      ? "Google actions will be executed through Civic MCP when the selected board allows them."
      : "Sign in with Civic before running live tool actions through Civic MCP.",
    connectUrl: null,
    connectLabel: user ? null : "Sign in with Civic",
    capabilities: requestedPermissions.map((permissionId) => ({
      permissionId,
      requiredScopes: [],
      grantedScopes: [],
      missingScopes: [],
      ready: Boolean(user),
      reason: user ? "ready" : "unauthenticated",
    })),
  });

  const nextActions = tools.map((tool) => {
    const missingPermissions = tool.requiresPermissions.filter(
      (permission) => !permissionStatus.grantedPermissions.includes(permission)
    );
    const grantedPermissions = tool.requiresPermissions.filter((permission) =>
      permissionStatus.grantedPermissions.includes(permission)
    );
    const requiredGoogleScopes = tool.requiresPermissions.flatMap((permission) => {
      const capability = googleStatus.capabilities.find(
        (entry) => entry.permissionId === permission
      );

      return capability?.requiredScopes ?? [];
    });
    const grantedGoogleScopes = requiredGoogleScopes.filter((scope) =>
      googleStatus.grantedScopes.includes(scope)
    );
    const missingGoogleScopes = requiredGoogleScopes.filter(
      (scope) => !grantedGoogleScopes.includes(scope)
    );

    let status:
      | "available"
      | "blocked_permission"
      | "blocked_google_configuration"
      | "blocked_google_connection"
      | "blocked_google_token"
      | "blocked_google_scope"
      | "not_required" = !tool.requiresPermissions.length ? "not_required" : "available";
    const blockedReasons: string[] = [];

    if (!user) {
      status = "blocked_permission";
      blockedReasons.push("missing_civic_session");
    } else if (missingPermissions.length) {
      status = "blocked_permission";
      blockedReasons.push("missing_civic_permission");
    }

    return {
      toolName: tool.name,
      label: tool.displayLabel ?? tool.name,
      description: tool.description,
      mocked: Boolean(tool.mocked),
      requiredPermissions: tool.requiresPermissions,
      grantedPermissions,
      missingPermissions,
      requiredGoogleScopes,
      grantedGoogleScopes,
      missingGoogleScopes,
      status,
      blockedReasons,
    };
  });

  return {
    requestedPermissions,
    permissionStatus,
    googleStatus,
    nextActions,
  };
}

export function listAllSensitiveToolDescriptors() {
  return listSensitiveMeetingTools().map((tool) => toToolDescriptor(tool));
}
