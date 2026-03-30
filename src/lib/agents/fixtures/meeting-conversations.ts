import {
  meetingContextMessageSchema,
  type MeetingContextMessage,
} from "@/lib/agents/schemas/meeting-plan";

function message(input: MeetingContextMessage): MeetingContextMessage {
  return meetingContextMessageSchema.parse(input);
}

export const meetingConversationFixtures = {
  obvious_meeting_request: {
    id: "obvious_meeting_request",
    label: "Obvious meeting request",
    messages: [
      message({
        id: "fixture-obvious-1",
        externalMessageId: "fixture-obvious-1",
        channelId: "fixture-channel",
        channelName: "launch-war-room",
        authorDisplayName: "Jiwoo",
        slackUserId: "U_JIWOO",
        content:
          "Can we get a 30 minute sync tomorrow afternoon to finalise the demo flow and assign owners?",
        timestamp: "2026-03-21T09:30:00.000Z",
        createdAt: "2026-03-21T09:30:00.000Z",
        threadId: null,
      }),
      message({
        id: "fixture-obvious-2",
        externalMessageId: "fixture-obvious-2",
        channelId: "fixture-channel",
        channelName: "launch-war-room",
        authorDisplayName: "Abdulrahman",
        slackUserId: "U_ABDUL",
        content:
          "Yes. I can do 3pm UK. We should cover onboarding, task execution, and the final demo script.",
        timestamp: "2026-03-21T09:32:00.000Z",
        createdAt: "2026-03-21T09:32:00.000Z",
        threadId: null,
      }),
      message({
        id: "fixture-obvious-3",
        externalMessageId: "fixture-obvious-3",
        channelId: "fixture-channel",
        channelName: "launch-war-room",
        authorDisplayName: "Mina",
        slackUserId: "U_MINA",
        content:
          "Please include me. I need to align on the Slack onboarding and the meeting-plan panel.",
        timestamp: "2026-03-21T09:34:00.000Z",
        createdAt: "2026-03-21T09:34:00.000Z",
        threadId: null,
      }),
    ],
  },
  needs_clarification: {
    id: "needs_clarification",
    label: "Needs clarification",
    messages: [
      message({
        id: "fixture-clarify-1",
        externalMessageId: "fixture-clarify-1",
        channelId: "fixture-channel",
        channelName: "team-chat",
        authorDisplayName: "Jiwoo",
        slackUserId: "U_JIWOO",
        content:
          "We might need a quick call sometime next week to unblock the email flow if this keeps slipping.",
        timestamp: "2026-03-21T11:00:00.000Z",
        createdAt: "2026-03-21T11:00:00.000Z",
        threadId: null,
      }),
      message({
        id: "fixture-clarify-2",
        externalMessageId: "fixture-clarify-2",
        channelId: "fixture-channel",
        channelName: "team-chat",
        authorDisplayName: "Sam",
        slackUserId: "U_SAM",
        content: "Agreed. We should decide after we hear back from design.",
        timestamp: "2026-03-21T11:04:00.000Z",
        createdAt: "2026-03-21T11:04:00.000Z",
        threadId: null,
      }),
    ],
  },
  no_action: {
    id: "no_action",
    label: "No meeting action",
    messages: [
      message({
        id: "fixture-noaction-1",
        externalMessageId: "fixture-noaction-1",
        channelId: "fixture-channel",
        channelName: "random",
        authorDisplayName: "Jiwoo",
        slackUserId: "U_JIWOO",
        content: "The deploy went through. Nice work everyone.",
        timestamp: "2026-03-21T12:15:00.000Z",
        createdAt: "2026-03-21T12:15:00.000Z",
        threadId: null,
      }),
      message({
        id: "fixture-noaction-2",
        externalMessageId: "fixture-noaction-2",
        channelId: "fixture-channel",
        channelName: "random",
        authorDisplayName: "Mina",
        slackUserId: "U_MINA",
        content: "Thanks. I’ll tidy up the docs this afternoon.",
        timestamp: "2026-03-21T12:17:00.000Z",
        createdAt: "2026-03-21T12:17:00.000Z",
        threadId: null,
      }),
    ],
  },
} as const;

export type MeetingConversationFixtureId = keyof typeof meetingConversationFixtures;

export const meetingConversationFixtureIds = Object.keys(
  meetingConversationFixtures
) as MeetingConversationFixtureId[];

export function getMeetingConversationFixture(
  fixtureId: MeetingConversationFixtureId
) {
  return meetingConversationFixtures[fixtureId];
}
