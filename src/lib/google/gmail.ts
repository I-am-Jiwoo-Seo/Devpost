import type {
  MeetingExecutionState,
  MeetingPlan,
} from "@/lib/agents/schemas/meeting-plan";
import { logProviderAction } from "@/lib/audit/logging";
import type { GoogleAccountConnection } from "@/lib/contracts/google-accounts";
import { resolveAuthorizedGoogleClient } from "@/lib/google/client";
import { buildBase64UrlMimeMessage } from "@/lib/google/email";
import { mapGoogleErrorToAppError } from "@/lib/providers/errors";

function buildRecipients(plan: MeetingPlan): string[] {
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
): string {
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

export interface GmailDraftExecutionResult {
  status: "executed" | "partial_success" | "failed";
  note: string;
  draftId: string | null;
  messageId: string | null;
  threadId: string | null;
  recipients: string[];
  subject: string;
}

export interface GmailSendExecutionResult {
  status: "executed" | "failed";
  note: string;
  messageId: string | null;
  threadId: string | null;
  recipients: string[];
  subject: string;
  sentFromDraftId: string | null;
}

function parseDraftResult(
  data: { id?: string | null; message?: { id?: string | null; threadId?: string | null } } | undefined,
  subject: string,
  recipients: string[]
): GmailDraftExecutionResult {
  const draftId = data?.id ?? null;
  const messageId = data?.message?.id ?? null;
  const threadId = data?.message?.threadId ?? null;

  if (!draftId) {
    return {
      status: "failed",
      note: "Gmail did not return a draft id for this request.",
      draftId: null,
      messageId,
      threadId,
      recipients,
      subject,
    };
  }

  return {
    status: recipients.length ? "executed" : "partial_success",
    note: recipients.length
      ? "Agenda draft created successfully in Gmail."
      : "Agenda draft created in Gmail, but no attendee email addresses were available so recipients were left blank.",
    draftId,
    messageId,
    threadId,
    recipients,
    subject,
  };
}

export async function createAgendaDraftFromMeetingPlan(
  connection: GoogleAccountConnection,
  plan: MeetingPlan,
  executionState?: MeetingExecutionState | null
): Promise<GmailDraftExecutionResult> {
  const { gmail } = await resolveAuthorizedGoogleClient(connection).catch((error) => {
    throw mapGoogleErrorToAppError(error);
  });
  const recipients = buildRecipients(plan);
  const subject = plan.title;
  const raw = buildBase64UrlMimeMessage({
    fromEmail: connection.googleEmail,
    to: recipients,
    subject,
    body: buildAgendaBody(plan, executionState),
  });

  const { data } = await gmail.users.drafts
    .create({
      userId: "me",
      requestBody: {
        message: {
          raw,
        },
      },
    })
    .catch((error) => {
      logProviderAction(
        "google_gmail_draft_failed",
        {
          actorId: connection.civicUserId,
          googleEmail: connection.googleEmail,
          recipientCount: recipients.length,
          error: error instanceof Error ? error.message : "Unknown Gmail draft failure",
        },
        "error"
      );
      throw mapGoogleErrorToAppError(error);
    });

  return parseDraftResult(data, subject, recipients);
}

export async function sendAgendaEmailFromMeetingPlan(
  connection: GoogleAccountConnection,
  plan: MeetingPlan,
  executionState?: MeetingExecutionState | null
): Promise<GmailSendExecutionResult> {
  const { gmail } = await resolveAuthorizedGoogleClient(connection).catch((error) => {
    throw mapGoogleErrorToAppError(error);
  });
  const recipients = buildRecipients(plan);
  const subject = plan.title;

  if (!recipients.length) {
    return {
      status: "failed",
      note: "No attendee email addresses are available yet. Draft the email first or add recipient emails before sending.",
      messageId: null,
      threadId: null,
      recipients,
      subject,
      sentFromDraftId: executionState?.gmailDraft?.draftId ?? null,
    };
  }

  if (executionState?.gmailDraft?.draftId) {
    const { data } = await gmail.users.drafts
      .send({
        userId: "me",
        requestBody: {
          id: executionState.gmailDraft.draftId,
        },
      })
      .catch((error) => {
        logProviderAction(
          "google_gmail_send_failed",
          {
            actorId: connection.civicUserId,
            googleEmail: connection.googleEmail,
            mode: "draft_send",
            recipientCount: recipients.length,
            error: error instanceof Error ? error.message : "Unknown Gmail send failure",
          },
          "error"
        );
        throw mapGoogleErrorToAppError(error);
      });

    return {
      status: data.id ? "executed" : "failed",
      note: data.id
        ? "Agenda email sent from the saved Gmail draft."
        : "Gmail did not return a sent message id for the draft send request.",
      messageId: data.id ?? null,
      threadId: data.threadId ?? null,
      recipients,
      subject,
      sentFromDraftId: executionState.gmailDraft.draftId,
    };
  }

  const raw = buildBase64UrlMimeMessage({
    fromEmail: connection.googleEmail,
    to: recipients,
    subject,
    body: buildAgendaBody(plan, executionState),
  });

  const { data } = await gmail.users.messages
    .send({
      userId: "me",
      requestBody: {
        raw,
      },
    })
    .catch((error) => {
      logProviderAction(
        "google_gmail_send_failed",
        {
          actorId: connection.civicUserId,
          googleEmail: connection.googleEmail,
          mode: "direct_send",
          recipientCount: recipients.length,
          error: error instanceof Error ? error.message : "Unknown Gmail send failure",
        },
        "error"
      );
      throw mapGoogleErrorToAppError(error);
    });

  return {
    status: data.id ? "executed" : "failed",
    note: data.id
      ? "Agenda email sent successfully through Gmail."
      : "Gmail did not return a sent message id for this request.",
    messageId: data.id ?? null,
    threadId: data.threadId ?? null,
    recipients,
    subject,
    sentFromDraftId: null,
  };
}
