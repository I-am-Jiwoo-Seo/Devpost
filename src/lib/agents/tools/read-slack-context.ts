import {
  getMeetingConversationFixture,
  meetingConversationFixtureIds,
} from "@/lib/agents/fixtures/meeting-conversations";
import {
  meetingContextSchema,
  meetingPlanRequestSchema,
  type MeetingContext,
  type MeetingPlanRequest,
} from "@/lib/agents/schemas/meeting-plan";
import { toMeetingContextMessages } from "@/lib/agents/slack-context";
import { defineAgentTool } from "@/lib/agents/tools/tool-contract";
import {
  listMessagesByIds,
  listMessagesByWorkspaceId,
  listRecentMessagesByWorkspaceChannelId,
  listRecentMessagesForAnalysisByWorkspaceId,
} from "@/lib/repositories/messages";
import {
  getWorkspaceByRouteKey,
  listWorkspaceChannelsByWorkspaceId,
} from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const readSlackContextInputSchema = meetingPlanRequestSchema;
const readSlackContextOutputSchema = meetingContextSchema;
const DEFAULT_MESSAGE_LIMIT = 24;

function summarizeChannelNames(messages: ReadonlyArray<MeetingContext["messages"][number]>): string[] {
  return Array.from(new Set(messages.map((message) => message.channelName)));
}

export const readSlackContextTool = defineAgentTool<
  MeetingPlanRequest,
  MeetingContext
>({
  name: "readSlackContext",
  description:
    "Loads a compact Slack conversation context from stored workspace messages, inline test messages, or local fixtures.",
  inputSchema: readSlackContextInputSchema,
  outputSchema: readSlackContextOutputSchema,
  requiresPermissions: [],
  async execute(rawInput) {
    const input = readSlackContextInputSchema.parse(rawInput);

    if (input.messages?.length) {
      const messages = input.messages
        .slice()
        .sort(
          (left, right) =>
            new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
        );

      return readSlackContextOutputSchema.parse({
        source: "inline",
        workspaceId: null,
        fixtureId: null,
        channelId: input.channelId ?? null,
        threadId: input.threadId ?? null,
        channelNames: summarizeChannelNames(messages),
        messageCount: messages.length,
        messages,
      });
    }

    if (input.fixtureId) {
      if (!meetingConversationFixtureIds.includes(input.fixtureId)) {
        throw new Error(`[meeting-agent] Unknown fixture: ${input.fixtureId}`);
      }

      const fixture = getMeetingConversationFixture(input.fixtureId);
      return readSlackContextOutputSchema.parse({
        source: "fixture",
        workspaceId: null,
        fixtureId: fixture.id,
        channelId: null,
        threadId: null,
        channelNames: summarizeChannelNames(fixture.messages),
        messageCount: fixture.messages.length,
        messages: fixture.messages,
      });
    }

    if (!input.workspaceId) {
      throw new Error(
        "[meeting-agent] Slack context requires workspaceId, fixtureId, or inline messages."
      );
    }

    const supabase = createSupabaseServerClient();
    const workspace = await getWorkspaceByRouteKey(input.workspaceId, supabase);

    if (!workspace) {
      throw new Error(`[meeting-agent] Workspace ${input.workspaceId} was not found.`);
    }

    const workspaceId = workspace.id;
    const channels = await listWorkspaceChannelsByWorkspaceId(workspaceId, supabase);
    const requestedLimit = input.limit ?? DEFAULT_MESSAGE_LIMIT;

    let storedMessages;

    if (input.messageIds?.length) {
      storedMessages = (await listMessagesByIds(input.messageIds, supabase)).filter(
        (message) => message.workspaceId === workspaceId
      );
    } else if (input.threadId) {
      storedMessages = (await listMessagesByWorkspaceId(workspaceId, supabase)).filter(
        (message) => {
          const rawPayload = message.rawPayload;
          const threadId =
            typeof rawPayload?.thread_ts === "string"
              ? rawPayload.thread_ts
              : typeof rawPayload?.ts === "string"
                ? rawPayload.ts
                : null;

          return threadId === input.threadId;
        }
      );
    } else if (input.channelId) {
      storedMessages = await listRecentMessagesByWorkspaceChannelId(
        workspaceId,
        input.channelId,
        requestedLimit,
        supabase
      );
    } else {
      storedMessages = await listRecentMessagesForAnalysisByWorkspaceId(
        workspaceId,
        { limit: requestedLimit },
        supabase
      );
    }

    const messages = toMeetingContextMessages(storedMessages, channels)
      .slice()
      .sort(
        (left, right) =>
          new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
      );

    return readSlackContextOutputSchema.parse({
      source: "workspace",
      workspaceId,
      fixtureId: null,
      channelId: input.channelId ?? null,
      threadId: input.threadId ?? null,
      channelNames: summarizeChannelNames(messages),
      messageCount: messages.length,
      messages,
    });
  },
});
