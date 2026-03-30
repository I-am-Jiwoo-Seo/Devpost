import { getSlackDemoEnv } from "@/lib/env";
import { fetchSlackAuthContext, fetchSlackConversation } from "@/lib/slack/client";
import { syncWorkspaceSlackHistory } from "@/lib/slack/sync-workspace-history";
import {
  createWorkspace,
  getWorkspaceByExternalDiscordGuildId,
  getWorkspaceBySlug,
  updateWorkspaceById,
  upsertWorkspaceChannelByExternalId,
} from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function slugifyWorkspaceName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-")
      .slice(0, 48) || "slack-workspace"
  );
}

function getWorkspaceIcon(name: string): string {
  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SL"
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

export async function createSlackDemoWorkspace() {
  const supabase = createSupabaseServerClient();
  const slackEnv = getSlackDemoEnv();
  const auth = await fetchSlackAuthContext();
  const conversation = await fetchSlackConversation(slackEnv.SLACK_DEMO_CHANNEL_ID);
  const teamId = conversation.teamId ?? auth.teamId ?? slackEnv.SLACK_DEMO_TEAM_ID;
  const teamName = auth.teamName || "Slack workspace";
  const workspaceName = `${teamName}`;

  let workspace = await getWorkspaceByExternalDiscordGuildId(teamId, supabase);

  if (workspace) {
    workspace = await updateWorkspaceById(
      workspace.id,
      {
        name: workspaceName,
        subtitle: `Connected to Slack channel ${conversation.name}.`,
        serverIcon: getWorkspaceIcon(workspaceName),
        externalDiscordGuildId: teamId,
      },
      supabase
    );
  } else {
    const baseSlug = slugifyWorkspaceName(workspaceName);
    const slug = await ensureUniqueWorkspaceSlug(baseSlug);
    workspace = await createWorkspace(
      {
        slug,
        name: workspaceName,
        subtitle: `Connected to Slack channel ${conversation.name}.`,
        aiSummary: "",
        serverIcon: getWorkspaceIcon(workspaceName),
        category: "general",
        externalDiscordGuildId: teamId,
      },
      supabase
    );
  }

  console.info(
    `[slack-onboarding] workspace prepared workspace=${workspace.id} team=${teamId} channel=${conversation.externalChannelId}`
  );

  await upsertWorkspaceChannelByExternalId(
    {
      workspaceId: workspace.id,
      externalDiscordChannelId: conversation.externalChannelId,
      name: conversation.name,
      purpose: conversation.purpose,
      isSelected: true,
    },
    supabase
  );

  const syncResult = await syncWorkspaceSlackHistory(workspace, {
    teamId,
    channelIds: [conversation.externalChannelId],
  });

  console.info(
    `[slack-onboarding] sync triggered workspace=${workspace.id} fetched=${syncResult.fetchedCount} inserted=${syncResult.savedCount}`
  );

  return {
    workspace,
    conversation,
    syncResult,
  };
}
