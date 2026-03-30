import type { SupabaseClient } from "@supabase/supabase-js";

import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getDiscordCurrentUser } from "@/lib/discord/oauth";
import type { Workspace } from "@/lib/contracts/workspaces";
import { upsertCivicDiscordIdentityLink } from "@/lib/repositories/identity-links";

export async function linkCivicUserToWorkspaceDiscordIdentity(
  workspace: Workspace,
  civicUser: CivicWorkflowUser,
  discordAccessToken: string,
  client?: SupabaseClient
) {
  if (!workspace.externalDiscordGuildId) {
    throw new Error(
      `[identity-link] Workspace ${workspace.id} is not connected to a Discord guild.`
    );
  }

  const discordUser = await getDiscordCurrentUser(discordAccessToken);
  const identityLink = await upsertCivicDiscordIdentityLink(
    {
      civicUserId: civicUser.id,
      workspaceId: workspace.id,
      externalDiscordGuildId: workspace.externalDiscordGuildId,
      externalDiscordUserId: discordUser.externalUserId,
      discordUsername: discordUser.username,
      discordDisplayName: discordUser.displayName,
    },
    client
  );

  console.info(
    `[identity-link] discord identity linked workspace=${workspace.id} civic=${civicUser.id} discord=${identityLink.externalDiscordUserId}`
  );

  return identityLink;
}
