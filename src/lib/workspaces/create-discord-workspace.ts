import { fetchGuildChannels } from "@/lib/discord/client";
import { syncWorkspaceDiscordHistory } from "@/lib/discord/sync-workspace-history";
import type { DiscordGuildRecord } from "@/lib/discord/types";
import type { WorkspaceChannel } from "@/lib/contracts/workspaces";
import {
  createWorkspace,
  getWorkspaceByExternalDiscordGuildId,
  getWorkspaceBySlug,
  listWorkspaceChannelsByWorkspaceId,
  updateWorkspaceById,
  updateWorkspaceChannelSelectionState,
  upsertWorkspaceChannelByExternalId,
} from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CreateDiscordWorkspaceInput {
  guild: DiscordGuildRecord;
  selectedChannelIds: string[];
}

function slugifyWorkspaceName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 48) || "discord-workspace";
}

function getServerIcon(name: string): string {
  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DM"
  );
}

async function ensureUniqueWorkspaceSlug(baseSlug: string): Promise<string> {
  const supabase = createSupabaseServerClient();
  let candidate = baseSlug;
  let suffix = 2;

  while (await getWorkspaceBySlug(candidate, supabase)) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export async function createDiscordWorkspace(
  input: CreateDiscordWorkspaceInput
) {
  const supabase = createSupabaseServerClient();
  const availableChannels = await fetchGuildChannels(input.guild.externalGuildId);
  const selectedChannels = availableChannels.filter((channel) =>
    input.selectedChannelIds.includes(channel.externalChannelId)
  );

  if (!selectedChannels.length) {
    throw new Error("No eligible Discord channels were selected for workspace creation.");
  }

  let workspace = await getWorkspaceByExternalDiscordGuildId(
    input.guild.externalGuildId,
    supabase
  );

  if (workspace) {
    workspace = await updateWorkspaceById(
      workspace.id,
      {
        name: input.guild.name,
        subtitle: `Connected to Discord server ${input.guild.name}.`,
        serverIcon: getServerIcon(input.guild.name),
        externalDiscordGuildId: input.guild.externalGuildId,
      },
      supabase
    );
  } else {
    const baseSlug = slugifyWorkspaceName(input.guild.name);
    const slug = await ensureUniqueWorkspaceSlug(baseSlug);
    workspace = await createWorkspace(
      {
        slug,
        name: input.guild.name,
        subtitle: `Connected to Discord server ${input.guild.name}.`,
        aiSummary: "",
        serverIcon: getServerIcon(input.guild.name),
        category: "general",
        externalDiscordGuildId: input.guild.externalGuildId,
      },
      supabase
    );
  }

  console.info(
    `[discord-onboarding] workspace created workspace=${workspace.id} guild=${input.guild.externalGuildId}`
  );

  const syncedChannels: WorkspaceChannel[] = [];

  for (const channel of selectedChannels) {
    const workspaceChannel = await upsertWorkspaceChannelByExternalId(
      {
        workspaceId: workspace.id,
        externalDiscordChannelId: channel.externalChannelId,
        name: channel.name,
        purpose: channel.purpose,
        isSelected: true,
      },
      supabase
    );
    syncedChannels.push(workspaceChannel);
  }

  const existingChannels = await listWorkspaceChannelsByWorkspaceId(workspace.id, supabase);

  await Promise.all(
    existingChannels.map((channel) =>
      updateWorkspaceChannelSelectionState(
        channel.id,
        syncedChannels.some((selected) => selected.id === channel.id),
        supabase
      )
    )
  );

  console.info(
    `[discord-onboarding] workspace channels linked workspace=${workspace.id} count=${syncedChannels.length}`
  );

  const syncResult = await syncWorkspaceDiscordHistory(workspace, {
    channelIds: selectedChannels.map((channel) => channel.externalChannelId),
  });

  console.info(
    `[discord-onboarding] sync triggered workspace=${workspace.id} fetched=${syncResult.fetchedCount} inserted=${syncResult.savedCount}`
  );

  return {
    workspace,
    syncResult,
  };
}
