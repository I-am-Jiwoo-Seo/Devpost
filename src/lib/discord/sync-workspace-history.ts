import {
  DiscordApiError,
  fetchChannelMessagePage,
  fetchDiscordChannel,
} from "@/lib/discord/client";
import { env } from "@/lib/env";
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

export interface ChannelSyncSummary {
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

export interface WorkspaceHistorySyncResult {
  boardId: string;
  channelsProcessed: number;
  fetchedCount: number;
  savedCount: number;
  updatedCount: number;
  duplicateCount: number;
  pageCount: number;
  channels: ChannelSyncSummary[];
  failures: Array<{ channelId: string; error: string }>;
  messages: Awaited<ReturnType<typeof listRecentMessagesByWorkspaceId>>;
}

interface ChannelSyncTarget {
  externalChannelId: string;
}

function getNewestTimestamp(timestamps: string[]): string | null {
  if (!timestamps.length) {
    return null;
  }

  return timestamps.reduce((latest, current) => {
    if (!latest) {
      return current;
    }

    return new Date(current).getTime() > new Date(latest).getTime() ? current : latest;
  }, timestamps[0] ?? null);
}

function getSelectedChannelTargets(
  storedChannels: Awaited<ReturnType<typeof listWorkspaceChannelsByWorkspaceId>>
): ChannelSyncTarget[] {
  return storedChannels
    .filter((channel) => channel.isSelected && channel.externalDiscordChannelId)
    .map((channel) => ({
      externalChannelId: channel.externalDiscordChannelId as string,
    }));
}

async function syncSingleChannelHistory(
  workspaceId: string,
  target: ChannelSyncTarget,
  pageSize: number,
  supabase: ReturnType<typeof createSupabaseServerClient>
): Promise<ChannelSyncSummary> {
  const channel = await fetchDiscordChannel(target.externalChannelId);
  const workspaceChannel = await upsertWorkspaceChannelByExternalId(
    {
      workspaceId,
      externalDiscordChannelId: channel.externalChannelId,
      name: channel.name,
      purpose: channel.purpose,
      isSelected: true,
    },
    supabase
  );

  console.info(
    `[discord-sync] channel started workspace=${workspaceId} channel=${channel.externalChannelId}`
  );

  let beforeMessageId: string | null = null;
  let pageCount = 0;
  let fetchedCount = 0;
  let savedCount = 0;
  let updatedCount = 0;
  let duplicateCount = 0;
  const fetchedTimestamps: string[] = [];

  while (true) {
    const page = await fetchChannelMessagePage(channel.externalChannelId, {
      limit: pageSize,
      beforeMessageId,
    });

    if (!page.length) {
      break;
    }

    pageCount += 1;
    fetchedCount += page.length;
    fetchedTimestamps.push(...page.map((message) => message.timestamp));

    console.info(
      `[discord-sync] page fetched workspace=${workspaceId} channel=${channel.externalChannelId} page=${pageCount} count=${page.length}`
    );

    const syncResult = await syncDiscordMessages(
      page.map((message) => ({
        workspaceId,
        channelId: workspaceChannel.id,
        externalMessageId: message.externalMessageId,
        externalAuthorId: message.externalAuthorId,
        authorDisplayName: message.authorDisplayName,
        content: message.content,
        timestamp: message.timestamp,
        rawPayload: message.rawPayload,
      })),
      supabase
    );

    savedCount += syncResult.inserted.length;
    updatedCount += syncResult.updated.length;
    duplicateCount += syncResult.skippedDuplicates;

    const oldestMessageId = page[page.length - 1]?.externalMessageId;

    if (!oldestMessageId || page.length < pageSize) {
      break;
    }

    beforeMessageId = oldestMessageId;
  }

  const linkedMessageCount = await countMessagesByChannelId(workspaceChannel.id, supabase);
  const refreshedChannel = await updateWorkspaceChannelLinkedMessageCount(
    workspaceChannel.id,
    linkedMessageCount,
    supabase
  );

  console.info(
    `[discord-sync] channel completed workspace=${workspaceId} channel=${channel.externalChannelId} pages=${pageCount} fetched=${fetchedCount} inserted=${savedCount} duplicates=${duplicateCount}`
  );

  return {
    channelId: refreshedChannel.id,
    name: refreshedChannel.name,
    purpose: refreshedChannel.purpose,
    externalChannelId: refreshedChannel.externalDiscordChannelId ?? channel.externalChannelId,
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

export async function syncWorkspaceDiscordHistory(
  workspace: Workspace,
  options?: {
    channelIds?: string[];
    pageSize?: number;
  }
): Promise<WorkspaceHistorySyncResult> {
  const supabase = createSupabaseServerClient();
  const pageSize = Math.max(1, Math.min(options?.pageSize ?? 100, 100));
  const storedChannels = await listWorkspaceChannelsByWorkspaceId(workspace.id, supabase);
  const requestedTargets =
    options?.channelIds?.length
      ? options.channelIds.map((channelId) => ({ externalChannelId: channelId }))
      : getSelectedChannelTargets(storedChannels);

  if (!requestedTargets.length && env.DISCORD_DEFAULT_CHANNEL_ID) {
    requestedTargets.push({ externalChannelId: env.DISCORD_DEFAULT_CHANNEL_ID });
  }

  if (!requestedTargets.length) {
    throw new Error(
      "No selected connected channels were found. Connect a Discord channel first or set DISCORD_DEFAULT_CHANNEL_ID."
    );
  }

  const seenChannelIds = new Set<string>();
  const targets = requestedTargets.filter((target) => {
    if (seenChannelIds.has(target.externalChannelId)) {
      return false;
    }

    seenChannelIds.add(target.externalChannelId);
    return true;
  });

  console.info(
    `[discord-sync] workspace started workspace=${workspace.id} channels=${targets.length}`
  );

  const results: ChannelSyncSummary[] = [];
  const failures: Array<{ channelId: string; error: string }> = [];

  for (const target of targets) {
    try {
      const channel = await fetchDiscordChannel(target.externalChannelId);

      if (
        workspace.externalDiscordGuildId &&
        channel.guildId &&
        workspace.externalDiscordGuildId !== channel.guildId
      ) {
        throw new Error(
          "The selected Discord channel belongs to a different guild than the workspace record."
        );
      }

      const result = await syncSingleChannelHistory(
        workspace.id,
        target,
        pageSize,
        supabase
      );
      results.push(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown channel sync failure";
      failures.push({
        channelId: target.externalChannelId,
        error: message,
      });
      console.error(
        `[discord-sync] channel failed workspace=${workspace.id} channel=${target.externalChannelId}`,
        error
      );
    }
  }

  if (!results.length) {
    throw new Error(failures[0]?.error ?? "Discord sync failed for all selected channels.");
  }

  const newestTimestamp = getNewestTimestamp(
    results
      .map((result) => result.newestTimestamp)
      .filter((timestamp): timestamp is string => Boolean(timestamp))
  );

  await updateWorkspaceDiscordMetadata(
    {
      workspaceId: workspace.id,
      externalDiscordGuildId: workspace.externalDiscordGuildId ?? env.DISCORD_DEFAULT_GUILD_ID,
      lastSyncedAt: new Date().toISOString(),
      lastMessageAt: newestTimestamp ?? workspace.lastMessageAt,
    },
    supabase
  );

  const recentMessages = await listRecentMessagesByWorkspaceId(workspace.id, 20, supabase);

  console.info(
    `[discord-sync] workspace completed workspace=${workspace.id} channels=${results.length} fetched=${results.reduce((sum, item) => sum + item.fetchedCount, 0)} inserted=${results.reduce((sum, item) => sum + item.savedCount, 0)}`
  );

  return {
    boardId: workspace.slug || workspace.id,
    channelsProcessed: results.length,
    fetchedCount: results.reduce((sum, item) => sum + item.fetchedCount, 0),
    savedCount: results.reduce((sum, item) => sum + item.savedCount, 0),
    updatedCount: results.reduce((sum, item) => sum + item.updatedCount, 0),
    duplicateCount: results.reduce((sum, item) => sum + item.duplicateCount, 0),
    pageCount: results.reduce((sum, item) => sum + item.pageCount, 0),
    channels: results,
    failures,
    messages: recentMessages,
  };
}

export { DiscordApiError };
