import type { BoardPermissionAction } from "@/lib/boards/permission-policy";
import type { CivicMcpToolSummary } from "@/lib/civic/mcp-client";

const preferredToolNames: Record<
  Exclude<BoardPermissionAction, "use_external_tools" | "execute_direct_action">,
  string[]
> = {
  read_channel_messages: ["slack-slack_get_channel_history", "slack-slack_get_thread_replies"],
  access_channel_history: ["slack-slack_get_channel_history", "slack-slack_get_thread_replies"],
  draft_channel_message: [],
  send_channel_message: ["slack-slack_post_message", "slack-slack_reply_to_thread"],
  create_calendar_event: ["google-calendar-create_event"],
  draft_email: ["google-gmail-draft_gmail_message"],
  send_email: ["google-gmail-send_gmail_message"],
  create_meeting_request: ["google-calendar-query_freebusy", "google-calendar-create_event"],
};

function matchesHeuristic(action: BoardPermissionAction, tool: CivicMcpToolSummary) {
  const haystack = `${tool.name} ${tool.title ?? ""} ${tool.description ?? ""}`.toLowerCase();

  switch (action) {
    case "read_channel_messages":
    case "access_channel_history":
      return haystack.includes("slack") && haystack.includes("history");
    case "draft_channel_message":
      return haystack.includes("slack") && haystack.includes("draft");
    case "send_channel_message":
      return haystack.includes("slack") && (haystack.includes("post") || haystack.includes("reply"));
    case "create_calendar_event":
      return haystack.includes("calendar") && haystack.includes("create");
    case "create_meeting_request":
      return haystack.includes("calendar") && (haystack.includes("freebusy") || haystack.includes("availability"));
    case "draft_email":
      return haystack.includes("gmail") && haystack.includes("draft");
    case "send_email":
      return haystack.includes("gmail") && haystack.includes("send");
    default:
      return false;
  }
}

export function resolveCivicToolName(
  action: Exclude<BoardPermissionAction, "use_external_tools" | "execute_direct_action">,
  tools: ReadonlyArray<CivicMcpToolSummary>,
  preferredName?: string | null
) {
  if (preferredName) {
    const preferredMatch = tools.find((tool) => tool.name === preferredName);

    if (preferredMatch) {
      return preferredMatch.name;
    }
  }

  const exactMatch = preferredToolNames[action]
    .map((name) => tools.find((tool) => tool.name === name))
    .find((tool): tool is CivicMcpToolSummary => Boolean(tool));

  if (exactMatch) {
    return exactMatch.name;
  }

  const heuristicMatch = tools.find((tool) => matchesHeuristic(action, tool));
  return heuristicMatch?.name ?? null;
}
