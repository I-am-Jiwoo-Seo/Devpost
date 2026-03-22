import "server-only";

import type {
  MeetingExecutionState,
  MeetingPlan,
  SlackPostExecutionResult,
} from "@/lib/agents/schemas/meeting-plan";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { executeBoardActionViaCivic } from "@/lib/civic/execution";
import { listMessagesByIds } from "@/lib/repositories/messages";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CivicCalendarEventExecutionResult {
  status: "executed" | "partial_success" | "failed";
  note: string;
  eventId: string | null;
  htmlLink: string | null;
  meetLink: string | null;
  meetLinkStatus: "created" | "missing";
  attendees: Array<{ email: string; displayName: string | null }>;
  calendarId: string;
}

export interface CivicGmailDraftExecutionResult {
  status: "executed" | "partial_success" | "failed";
  note: string;
  draftId: string | null;
  messageId: string | null;
  threadId: string | null;
  recipients: string[];
  subject: string;
}

export interface CivicGmailSendExecutionResult {
  status: "executed" | "failed";
  note: string;
  messageId: string | null;
  threadId: string | null;
  recipients: string[];
  subject: string;
  sentFromDraftId: string | null;
}

type JsonRecord = Record<string, unknown>;

function buildEventDescription(plan: MeetingPlan): string {
  const sections = [
    plan.summary,
    plan.rationale,
    plan.agendaItems.length
      ? `Agenda:\n${plan.agendaItems.map((item) => `- ${item}`).join("\n")}`
      : null,
    plan.actionItems.length
      ? `Action items:\n${plan.actionItems.map((item) => `- ${item}`).join("\n")}`
      : null,
  ].filter(Boolean);

  return sections.join("\n\n");
}

function resolveMeetingWindow(plan: MeetingPlan) {
  if (!plan.proposedTime.isoStart) {
    throw new Error(
      "[meeting] Meeting plan is missing an ISO start time. Clarify the time before creating a calendar event."
    );
  }

  const timezone = plan.proposedTime.timezone ?? "UTC";
  const startDateTime = plan.proposedTime.isoStart;
  const endDateTime =
    plan.proposedTime.isoEnd ??
    new Date(new Date(startDateTime).getTime() + 30 * 60 * 1000).toISOString();

  return {
    startDateTime,
    endDateTime,
    timezone,
  };
}

function buildRecipients(plan: MeetingPlan) {
  return Array.from(
    new Set(
      plan.attendees
        .map((attendee) => attendee.email)
        .filter((email): email is string => Boolean(email?.trim()))
    )
  );
}

function buildAgendaBody(
  plan: MeetingPlan,
  executionState?: MeetingExecutionState | null
) {
  const lines = [
    plan.summary,
    "",
    `Proposed time: ${
      plan.proposedTime.naturalLanguage ??
      plan.proposedTime.isoStart ??
      "Time still needs confirmation"
    }`,
  ];

  const meetLink = executionState?.calendarEvent?.meetLink ?? null;

  if (meetLink) {
    lines.push(`Google Meet: ${meetLink}`);
  }

  if (plan.agendaItems.length) {
    lines.push("", "Agenda:", ...plan.agendaItems.map((item) => `- ${item}`));
  }

  if (plan.actionItems.length) {
    lines.push("", "Action items:", ...plan.actionItems.map((item) => `- ${item}`));
  }

  return lines.join("\n");
}

function formatAgendaItems(plan: MeetingPlan) {
  if (!plan.agendaItems.length) {
    return "- Review the requested meeting topic\n- Confirm owners and next steps";
  }

  return plan.agendaItems.map((item) => `- ${item}`).join("\n");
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
    primaryLink
      ? `Link: ${primaryLink}`
      : "Link: Calendar event created, but no shareable link is available yet.",
    "",
    "Agenda:",
    formatAgendaItems(plan),
  ].join("\n");
}

function toStructuredContent(data: unknown): JsonRecord {
  if (!data || typeof data !== "object") {
    return {};
  }

  const candidate = data as JsonRecord;
  if (
    "structuredContent" in candidate &&
    candidate.structuredContent &&
    typeof candidate.structuredContent === "object"
  ) {
    return candidate.structuredContent as JsonRecord;
  }

  return candidate;
}

function collectStringValues(input: unknown, keys: readonly string[], results: string[] = []) {
  if (typeof input === "string") {
    return results;
  }

  if (Array.isArray(input)) {
    for (const entry of input) {
      collectStringValues(entry, keys, results);
    }
    return results;
  }

  if (!input || typeof input !== "object") {
    return results;
  }

  for (const [key, value] of Object.entries(input as JsonRecord)) {
    if (keys.includes(key) && typeof value === "string" && value.trim()) {
      results.push(value.trim());
    }

    collectStringValues(value, keys, results);
  }

  return results;
}

function pickFirstString(input: unknown, keys: readonly string[]) {
  return collectStringValues(input, keys, [])[0] ?? null;
}

function buildFailureNote(message: string, authorizationUrl?: string | null) {
  if (!authorizationUrl) {
    return message;
  }

  return `${message} Authorize the requested provider in Civic and retry: ${authorizationUrl}`;
}

export async function createCalendarEventViaCivic(input: {
  workspaceId: string;
  actor: CivicWorkflowUser;
  plan: MeetingPlan;
}): Promise<CivicCalendarEventExecutionResult> {
  const meetingWindow = resolveMeetingWindow(input.plan);
  const attendees = input.plan.attendees
    .filter((attendee) => Boolean(attendee.email))
    .map((attendee) => ({
      email: attendee.email as string,
      displayName: attendee.displayName || null,
    }));

  const result = await executeBoardActionViaCivic({
    boardId: input.workspaceId,
    workspaceId: input.workspaceId,
    action: "create_calendar_event",
    tool: "google-calendar-create_event",
    actor: {
      type: "user",
      id: input.actor.id,
    },
    metadata: {
      title: input.plan.title,
      attendeeCount: attendees.length,
    },
    input: {
      calendar_id: "primary",
      summary: input.plan.title,
      description: buildEventDescription(input.plan),
      start_time: meetingWindow.startDateTime,
      end_time: meetingWindow.endDateTime,
      timezone: meetingWindow.timezone,
      attendees: attendees.map((attendee) => attendee.email),
      add_google_meet: true,
    },
  });

  if (!result.ok) {
    return {
      status: "failed",
      note: buildFailureNote(
        result.error ?? "Civic could not create the calendar event.",
        result.authorizationUrl ?? null
      ),
      eventId: null,
      htmlLink: null,
      meetLink: null,
      meetLinkStatus: "missing",
      attendees,
      calendarId: "primary",
    };
  }

  const structured = toStructuredContent(result.data);
  const eventId = pickFirstString(structured, ["eventId", "event_id", "id"]);
  const htmlLink = pickFirstString(structured, [
    "htmlLink",
    "html_link",
    "eventLink",
    "event_link",
    "link",
    "url",
  ]);
  const meetLink = pickFirstString(structured, [
    "meetLink",
    "meet_link",
    "hangoutLink",
    "hangout_link",
    "conferenceLink",
    "conference_link",
    "videoLink",
    "video_link",
  ]);

  if (!eventId && !htmlLink) {
    return {
      status: "failed",
      note: result.summary ?? "Civic completed the request, but no calendar event details were returned.",
      eventId: null,
      htmlLink: null,
      meetLink: null,
      meetLinkStatus: "missing",
      attendees,
      calendarId: "primary",
    };
  }

  return {
    status: meetLink ? "executed" : "partial_success",
    note:
      result.summary ??
      (meetLink
        ? "Calendar event created successfully with a Google Meet link."
        : "Calendar event created, but Google Meet link generation is still pending or unavailable."),
    eventId,
    htmlLink,
    meetLink,
    meetLinkStatus: meetLink ? "created" : "missing",
    attendees,
    calendarId: pickFirstString(structured, ["calendarId", "calendar_id"]) ?? "primary",
  };
}

export async function draftAgendaEmailViaCivic(input: {
  workspaceId: string;
  actor: CivicWorkflowUser;
  plan: MeetingPlan;
  executionState?: MeetingExecutionState | null;
}): Promise<CivicGmailDraftExecutionResult> {
  const recipients = buildRecipients(input.plan);
  const subject = input.plan.title;
  const result = await executeBoardActionViaCivic({
    boardId: input.workspaceId,
    workspaceId: input.workspaceId,
    action: "draft_email",
    tool: "google-gmail-draft_gmail_message",
    actor: {
      type: "user",
      id: input.actor.id,
    },
    metadata: {
      title: subject,
      recipientCount: recipients.length,
    },
    input: {
      to: recipients.join(","),
      subject,
      body: buildAgendaBody(input.plan, input.executionState ?? null),
      body_format: "plain",
    },
  });

  if (!result.ok) {
    return {
      status: "failed",
      note: buildFailureNote(
        result.error ?? "Civic could not create the Gmail draft.",
        result.authorizationUrl ?? null
      ),
      draftId: null,
      messageId: null,
      threadId: null,
      recipients,
      subject,
    };
  }

  const structured = toStructuredContent(result.data);
  const draftId = pickFirstString(structured, ["draftId", "draft_id", "id"]);
  const messageId = pickFirstString(structured, ["messageId", "message_id"]);
  const threadId = pickFirstString(structured, ["threadId", "thread_id"]);

  return {
    status: draftId ? (recipients.length ? "executed" : "partial_success") : "failed",
    note:
      result.summary ??
      (draftId
        ? recipients.length
          ? "Agenda draft created successfully in Gmail."
          : "Agenda draft created in Gmail, but no attendee email addresses were available so recipients were left blank."
        : "Civic did not return a Gmail draft id for this request."),
    draftId,
    messageId,
    threadId,
    recipients,
    subject,
  };
}

export async function sendAgendaEmailViaCivic(input: {
  workspaceId: string;
  actor: CivicWorkflowUser;
  plan: MeetingPlan;
  executionState?: MeetingExecutionState | null;
}): Promise<CivicGmailSendExecutionResult> {
  const recipients = buildRecipients(input.plan);
  const subject = input.plan.title;

  if (!recipients.length) {
    return {
      status: "failed",
      note: "No attendee email addresses are available yet. Draft the email first or add recipient emails before sending.",
      messageId: null,
      threadId: null,
      recipients,
      subject,
      sentFromDraftId: input.executionState?.gmailDraft?.draftId ?? null,
    };
  }

  const result = await executeBoardActionViaCivic({
    boardId: input.workspaceId,
    workspaceId: input.workspaceId,
    action: "send_email",
    tool: "google-gmail-send_gmail_message",
    actor: {
      type: "user",
      id: input.actor.id,
    },
    metadata: {
      title: subject,
      recipientCount: recipients.length,
      sentFromDraftId: input.executionState?.gmailDraft?.draftId ?? null,
    },
    input: {
      to: recipients.join(","),
      subject,
      body: buildAgendaBody(input.plan, input.executionState ?? null),
      body_format: "plain",
    },
  });

  if (!result.ok) {
    return {
      status: "failed",
      note: buildFailureNote(
        result.error ?? "Civic could not send the Gmail message.",
        result.authorizationUrl ?? null
      ),
      messageId: null,
      threadId: null,
      recipients,
      subject,
      sentFromDraftId: input.executionState?.gmailDraft?.draftId ?? null,
    };
  }

  const structured = toStructuredContent(result.data);
  const messageId = pickFirstString(structured, ["messageId", "message_id", "id"]);
  const threadId = pickFirstString(structured, ["threadId", "thread_id"]);

  return {
    status: messageId ? "executed" : "failed",
    note:
      result.summary ??
      (messageId
        ? "Agenda email sent successfully through Gmail."
        : "Civic did not return a Gmail sent message id for this request."),
    messageId,
    threadId,
    recipients,
    subject,
    sentFromDraftId: input.executionState?.gmailDraft?.draftId ?? null,
  };
}

export async function postMeetingUpdateToSlackViaCivic(input: {
  workspaceId: string;
  actor: CivicWorkflowUser;
  plan: MeetingPlan;
  executionState: MeetingExecutionState;
}): Promise<SlackPostExecutionResult> {
  const sourceMessageIds = input.plan.sourceMessages.map((message) => message.messageId);

  if (!sourceMessageIds.length) {
    return {
      status: "failed",
      note: "No source Slack messages were available to determine which channel should receive the update.",
      channelId: null,
      messageTs: null,
    };
  }

  const supabase = createSupabaseServerClient();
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

  const result = await executeBoardActionViaCivic({
    boardId: input.workspaceId,
    workspaceId: input.workspaceId,
    action: "send_channel_message",
    tool: "slack-slack_post_message",
    actor: {
      type: "user",
      id: input.actor.id,
    },
    metadata: {
      channelId,
      title: input.plan.title,
    },
    input: {
      channel_id: channelId,
      text: buildSlackMeetingMessage(input.plan, input.executionState),
    },
  });

  if (!result.ok) {
    return {
      status: "failed",
      note: buildFailureNote(
        result.error ?? "Civic could not post the meeting update to Slack.",
        result.authorizationUrl ?? null
      ),
      channelId,
      messageTs: null,
    };
  }

  const structured = toStructuredContent(result.data);
  const messageTs = pickFirstString(structured, ["messageTs", "message_ts", "ts"]);
  const returnedChannelId =
    pickFirstString(structured, ["channelId", "channel_id", "channel"]) ?? channelId;

  return {
    status: "executed",
    note: result.summary ?? "Posted the meeting link and agenda summary back to Slack.",
    channelId: returnedChannelId,
    messageTs,
  };
}
