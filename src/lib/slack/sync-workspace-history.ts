import {
  fetchSlackConversation,
  fetchSlackConversationHistoryPage,
  fetchSlackUser,
  SlackApiError,
} from "@/lib/slack/client";
import { mapSlackMessage } from "@/lib/slack/mappers";
import {
  countMessagesByChannelId,
  listRecentMessagesByWorkspaceId,
  syncDiscordMessages,
} from "@/lib/repositories/messages";
import {
  listWorkspaceChannelsByWorkspaceId,
  updateWorkspaceChannelLinkedMessageCount,
  updateWorkspaceDiscordMetadata,
  upsertWorkspaceChannelByExternalId,
} from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Workspace } from "@/lib/contracts/workspaces";

export interface SlackChannelSyncSummary {
  channelId: string;
  name: string;
  purpose: string;
  externalChannelId: string;
  linkedMessageCount: number;
  isSelected: boolean;
  pageCount: number;
  fetchedCount: number;
  savedCount: number;
  updatedCount: number;
  duplicateCount: number;
  newestTimestamp: string | null;
}

export interface SlackWorkspaceHistorySyncResult {
  boardId: string;
  channelsProcessed: number;
  fetchedCount: number;
  savedCount: number;
  updatedCount: number;
  duplicateCount: number;
  pageCount: number;
  channels: SlackChannelSyncSummary[];
  failures: Array<{ channelId: string; error: string }>;
  messages: Awaited<ReturnType<typeof listRecentMessagesByWorkspaceId>>;
}

function getNewestTimestamp(timestamps: string[]): string | null {
  if (!timestamps.length) {
    return null;
  }

  return timestamps.reduce((latest, current) =>
    new Date(current).getTime() > new Date(latest).getTime() ? current : latest
  );
}

async function syncSingleSlackChannelHistory(
  workspaceId: string,
  externalChannelId: string,
  pageSize: number
): Promise<SlackChannelSyncSummary> {
  const supabase = createSupabaseServerClient();
  const conversation = await fetchSlackConversation(externalChannelId);
  const workspaceChannel = await upsertWorkspaceChannelByExternalId(
    {
      workspaceId,
      externalDiscordChannelId: conversation.externalChannelId,
      name: conversation.name,
      purpose: conversation.purpose,
      isSelected: true,
    },
    supabase
  );

  console.info(
    `[slack-sync] channel started workspace=${workspaceId} channel=${conversation.externalChannelId}`
  );

  const authorCache = new Map<string, string>();
  let cursor: string | null = null;
  let pageCount = 0;
  let fetchedCount = 0;
  let savedCount = 0;
  let updatedCount = 0;
  let duplicateCount = 0;
  const fetchedTimestamps: string[] = [];

  while (true) {
    const page = await fetchSlackConversationHistoryPage(externalChannelId, {
      cursor,
      limit: pageSize,
    });

    if (!page.messages.length) {
      break;
    }

    pageCount += 1;
    fetchedCount += page.messages.length;

    console.info(
      `[slack-sync] page fetched workspace=${workspaceId} channel=${externalChannelId} page=${pageCount} count=${page.messages.length}`
    );

    const normalizedMessages = await Promise.all(
      page.messages.map(async (message) => {
        const authorId = message.user ?? message.bot_id ?? null;
        let authorDisplayName = message.username?.trim() || "";

        if (!authorDisplayName && authorId) {
          const cached = authorCache.get(authorId);

          if (cached) {
            authorDisplayName = cached;
          } else {
            try {
              const slackUser = await fetchSlackUser(authorId);
              authorDisplayName = slackUser.displayName;
              authorCache.set(authorId, authorDisplayName);
            } catch {
              authorDisplayName = authorId;
            }
          }
        }

        if (!authorDisplayName) {
          authorDisplayName = "Slack user";
        }

        const normalized = mapSlackMessage(
          message,
          conversation.externalChannelId,
          authorDisplayName
        );
        fetchedTimestamps.push(normalized.timestamp);

        return {
          workspaceId,
          channelId: workspaceChannel.id,
          externalMessageId: normalized.externalMessageId,
          externalAuthorId: normalized.externalAuthorId,
          authorDisplayName: normalized.authorDisplayName,
          content: normalized.content,
          timestamp: normalized.timestamp,
          rawPayload: normalized.rawPayload,
        };
      })
    );

    const syncResult = await syncDiscordMessages(normalizedMessages, supabase);
    savedCount += syncResult.inserted.length;
    updatedCount += syncResult.updated.length;
    duplicateCount += syncResult.skippedDuplicates;

    if (!page.nextCursor) {
      break;
    }

    cursor = page.nextCursor;
  }

  const linkedMessageCount = await countMessagesByChannelId(workspaceChannel.id, supabase);
  const refreshedChannel = await updateWorkspaceChannelLinkedMessageCount(
    workspaceChannel.id,
    linkedMessageCount,
    supabase
  );

  console.info(
    `[slack-sync] channel completed workspace=${workspaceId} channel=${externalChannelId} pages=${pageCount} fetched=${fetchedCount} inserted=${savedCount} duplicates=${duplicateCount}`
  );

  return {
    channelId: refreshedChannel.id,
    name: refreshedChannel.name,
    purpose: refreshedChannel.purpose,
    externalChannelId: refreshedChannel.externalDiscordChannelId ?? externalChannelId,
    linkedMessageCount: refreshedChannel.linkedMessageCount,
    isSelected: refreshedChannel.isSelected,
    pageCount,
    fetchedCount,
    savedCount,
    updatedCount,
    duplicateCount,
    newestTimestamp: getNewestTimestamp(fetchedTimestamps),
  };
}

export async function syncWorkspaceSlackHistory(
  workspace: Workspace,
  options: {
    channelIds: string[];
    teamId: string;
    pageSize?: number;
  }
): Promise<SlackWorkspaceHistorySyncResult> {
  const supabase = createSupabaseServerClient();
  const storedChannels = await listWorkspaceChannelsByWorkspaceId(workspace.id, supabase);
  const channelIds = Array.from(
    new Set(
      options.channelIds.length
        ? options.channelIds
        : storedChannels
            .filter((channel) => channel.isSelected && channel.externalDiscordChannelId)
            .map((channel) => channel.externalDiscordChannelId as string)
    )
  );

  if (!channelIds.length) {
    throw new Error(
      "No Slack channels are configured for this workspace. Set a demo Slack channel first."
    );
  }

  console.info(
    `[slack-sync] workspace started workspace=${workspace.id} channels=${channelIds.length}`
  );

  const pageSize = Math.max(1, Math.min(options.pageSize ?? 200, 200));
  const channels: SlackChannelSyncSummary[] = [];
  const failures: Array<{ channelId: string; error: string }> = [];

  for (const channelId of channelIds) {
    try {
      const summary = await syncSingleSlackChannelHistory(workspace.id, channelId, pageSize);
      channels.push(summary);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown Slack sync failure";
      failures.push({ channelId, error: message });
      console.error(
        `[slack-sync] channel failed workspace=${workspace.id} channel=${channelId}`,
        error
      );
    }
  }

  if (!channels.length) {
    throw new Error(failures[0]?.error ?? "Slack sync failed for all selected channels.");
  }

  const newestTimestamp = getNewestTimestamp(
    channels
      .map((channel) => channel.newestTimestamp)
      .filter((timestamp): timestamp is string => Boolean(timestamp))
  );

  await updateWorkspaceDiscordMetadata(
    {
      workspaceId: workspace.id,
      externalDiscordGuildId: options.teamId,
      lastSyncedAt: new Date().toISOString(),
      lastMessageAt: newestTimestamp ?? workspace.lastMessageAt,
    },
    supabase
  );

  const recentMessages = await listRecentMessagesByWorkspaceId(workspace.id, 20, supabase);

  console.info(
    `[slack-sync] workspace completed workspace=${workspace.id} channels=${channels.length} fetched=${channels.reduce((sum, channel) => sum + channel.fetchedCount, 0)} inserted=${channels.reduce((sum, channel) => sum + channel.savedCount, 0)}`
  );

  return {
    boardId: workspace.slug || workspace.id,
    channelsProcessed: channels.length,
    fetchedCount: channels.reduce((sum, channel) => sum + channel.fetchedCount, 0),
    savedCount: channels.reduce((sum, channel) => sum + channel.savedCount, 0),
    updatedCount: channels.reduce((sum, channel) => sum + channel.updatedCount, 0),
    duplicateCount: channels.reduce((sum, channel) => sum + channel.duplicateCount, 0),
    pageCount: channels.reduce((sum, channel) => sum + channel.pageCount, 0),
    channels,
    failures,
    messages: recentMessages,
  };
}

export { SlackApiError };


