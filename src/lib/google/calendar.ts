import type { calendar_v3 } from "googleapis";

import type { MeetingPlan } from "@/lib/agents/schemas/meeting-plan";
import { logProviderAction } from "@/lib/audit/logging";
import type { GoogleAccountConnection } from "@/lib/contracts/google-accounts";
import { resolveAuthorizedGoogleClient } from "@/lib/google/client";
import { mapGoogleErrorToAppError } from "@/lib/providers/errors";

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
      "[google-calendar] Meeting plan is missing an ISO start time. Clarify the time before creating a calendar event."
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

function extractMeetLink(event: calendar_v3.Schema$Event): string | null {
  if (typeof event.hangoutLink === "string" && event.hangoutLink.length) {
    return event.hangoutLink;
  }

  const videoEntryPoint = event.conferenceData?.entryPoints?.find(
    (entryPoint) => entryPoint.entryPointType === "video"
  );

  return videoEntryPoint?.uri ?? null;
}

export interface CalendarEventExecutionResult {
  status: "executed" | "partial_success" | "failed";
  note: string;
  eventId: string | null;
  htmlLink: string | null;
  meetLink: string | null;
  meetLinkStatus: "created" | "missing";
  attendees: Array<{ email: string; displayName: string | null }>;
  calendarId: string;
}

export async function createCalendarEventFromMeetingPlan(
  connection: GoogleAccountConnection,
  plan: MeetingPlan
): Promise<CalendarEventExecutionResult> {
  const { calendar } = await resolveAuthorizedGoogleClient(connection).catch((error) => {
    throw mapGoogleErrorToAppError(error);
  });
  const meetingWindow = resolveMeetingWindow(plan);
  const attendees = plan.attendees
    .filter((attendee) => Boolean(attendee.email))
    .map((attendee) => ({
      email: attendee.email as string,
      displayName: attendee.displayName || null,
    }));

  const requestId = crypto.randomUUID();
  const { data } = await calendar.events
    .insert({
      calendarId: "primary",
      conferenceDataVersion: 1,
      requestBody: {
        summary: plan.title,
        description: buildEventDescription(plan),
        start: {
          dateTime: meetingWindow.startDateTime,
          timeZone: meetingWindow.timezone,
        },
        end: {
          dateTime: meetingWindow.endDateTime,
          timeZone: meetingWindow.timezone,
        },
        attendees: attendees.map((attendee) => ({
          email: attendee.email,
          displayName: attendee.displayName ?? undefined,
        })),
        conferenceData: {
          createRequest: {
            requestId,
            conferenceSolutionKey: {
              type: "hangoutsMeet",
            },
          },
        },
      },
    })
    .catch((error) => {
      logProviderAction(
        "google_calendar_create_failed",
        {
          actorId: connection.civicUserId,
          googleEmail: connection.googleEmail,
          requestId,
          attendeeCount: attendees.length,
          error: error instanceof Error ? error.message : "Unknown calendar failure",
        },
        "error"
      );
      throw mapGoogleErrorToAppError(error);
    });

  const eventId = data.id ?? null;
  const htmlLink = data.htmlLink ?? null;
  const meetLink = extractMeetLink(data);

  if (!eventId) {
    return {
      status: "failed",
      note: "Google Calendar did not return an event id for this request.",
      eventId: null,
      htmlLink,
      meetLink,
      meetLinkStatus: meetLink ? "created" : "missing",
      attendees,
      calendarId: "primary",
    };
  }

  if (!meetLink) {
    return {
      status: "partial_success",
      note: "Calendar event created, but Google Meet link generation is still pending or unavailable.",
      eventId,
      htmlLink,
      meetLink: null,
      meetLinkStatus: "missing",
      attendees,
      calendarId: "primary",
    };
  }

  return {
    status: "executed",
    note: "Calendar event created successfully with a Google Meet link.",
    eventId,
    htmlLink,
    meetLink,
    meetLinkStatus: "created",
    attendees,
    calendarId: "primary",
  };
}
