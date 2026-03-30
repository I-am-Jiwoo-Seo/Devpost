import type {
  MeetingExecutionState,
  MeetingPlan,
} from "@/lib/agents/schemas/meeting-plan";
import { listMessagesByIds } from "@/lib/repositories/messages";
import { postSlackMessage } from "@/lib/slack/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SlackMeetingPostResult {
  status: "executed" | "failed";
  note: string;
  channelId: string | null;
  messageTs: string | null;
}

function formatAgendaItems(plan: MeetingPlan) {
  if (!plan.agendaItems.length) {
    return "• Review the requested meeting topic\n• Confirm owners and next steps";
  }

  return plan.agendaItems.map((item) => `• ${item}`).join("\n");
}

function buildSlackMeetingMessage(
  plan: MeetingPlan,
  executionState: MeetingExecutionState
) {
  const event = executionState.calendarEvent;

  if (!event) {
    throw new Error("[slack] Cannot post a meeting update before the calendar event exists.");
  }

  const timing =
    plan.proposedTime.naturalLanguage ??
    plan.proposedTime.isoStart ??
    "Time to be confirmed";
  const primaryLink = event.meetLink ?? event.htmlLink ?? null;

  return [
    `Meeting scheduled: *${plan.title}*`,
    `Time: ${timing}`,
    primaryLink ? `Link: ${primaryLink}` : "Link: Calendar event created, but no shareable link is available yet.",
    "",
    "Agenda:",
    formatAgendaItems(plan),
  ].join("\n");
}

export async function postMeetingUpdateToSlack(
  plan: MeetingPlan,
  executionState: MeetingExecutionState
): Promise<SlackMeetingPostResult> {
  const supabase = createSupabaseServerClient();
  const sourceMessageIds = plan.sourceMessages.map((message) => message.messageId);

  if (!sourceMessageIds.length) {
    return {
      status: "failed",
      note: "No source Slack messages were available to determine which channel should receive the update.",
      channelId: null,
      messageTs: null,
    };
  }

  const sourceMessages = await listMessagesByIds(sourceMessageIds, supabase);
  const channelId = sourceMessages[0]?.channelId ?? null;

  if (!channelId) {
    return {
      status: "failed",
      note: "The source Slack channel could not be resolved from the grounded messages.",
      channelId: null,
      messageTs: null,
    };
  }

  const response = await postSlackMessage({
    channelId,
    text: buildSlackMeetingMessage(plan, executionState),
  });

  return {
    status: "executed",
    note: "Posted the meeting link and agenda summary back to Slack.",
    channelId: response.channelId,
    messageTs: response.messageTs || null,
  };
}
