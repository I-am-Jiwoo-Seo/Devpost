import {
  canBoardPerformAction,
  normalizeBoardPermissionPolicy,
  type BoardPermissionAction,
  type BoardPermissionPolicy,
} from "@/lib/boards/permission-policy";
import { getWorkspaceContextByWorkspaceId } from "@/lib/repositories/context";
import { getWorkspaceByRouteKey } from "@/lib/repositories/workspaces";
import { AppProviderError } from "@/lib/providers/errors";

function toActionLabel(action: BoardPermissionAction) {
  switch (action) {
    case "read_channel_messages":
      return "read channel messages";
    case "access_channel_history":
      return "access channel history";
    case "draft_channel_message":
      return "draft channel messages";
    case "send_channel_message":
      return "send channel messages";
    case "create_calendar_event":
      return "create calendar events";
    case "draft_email":
      return "draft emails";
    case "send_email":
      return "send emails";
    case "create_meeting_request":
      return "create meeting requests";
    case "use_external_tools":
      return "use external tools";
    default:
      return "execute actions directly";
  }
}

export async function getBoardPermissionPolicyForRouteKey(
  routeKey: string
): Promise<BoardPermissionPolicy | null> {
  const workspace = await getWorkspaceByRouteKey(routeKey);

  if (!workspace) {
    return null;
  }

  const context = await getWorkspaceContextByWorkspaceId(workspace.id);
  return normalizeBoardPermissionPolicy(context?.permissionPolicy);
}

export async function assertBoardAllowsAction(
  routeKey: string,
  action: BoardPermissionAction
) {
  const policy = await getBoardPermissionPolicyForRouteKey(routeKey);

  if (!policy) {
    return;
  }

  if (canBoardPerformAction(policy, action)) {
    return;
  }

  throw new AppProviderError({
    code: "board_policy_blocked",
    provider: "board_policy",
    message: `[board-policy] ${routeKey} blocked action ${action}`,
    userMessage: `This board is configured to prevent the agent from trying to ${toActionLabel(
      action
    )}. Update the board's Add Context → Permissions settings first.`,
    statusCode: 403,
    details: {
      routeKey,
      action,
    },
  });
}
