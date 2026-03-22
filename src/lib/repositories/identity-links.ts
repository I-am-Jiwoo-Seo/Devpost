import type { SupabaseClient } from "@supabase/supabase-js";

import type { CivicDiscordIdentityLink } from "@/lib/contracts/identity-links";
import { toString } from "@/lib/repositories/row-helpers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapIdentityLinkRow(row: Record<string, unknown>): CivicDiscordIdentityLink {
  return {
    id: toString(row.id),
    civicUserId: toString(row.civic_user_id),
    workspaceId: toString(row.workspace_id),
    externalDiscordGuildId: toString(row.external_discord_guild_id),
    externalDiscordUserId: toString(row.external_discord_user_id),
    discordUsername: toString(row.discord_username),
    discordDisplayName: toString(row.discord_display_name),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

export interface UpsertCivicDiscordIdentityLinkInput {
  civicUserId: string;
  workspaceId: string;
  externalDiscordGuildId: string;
  externalDiscordUserId: string;
  discordUsername: string;
  discordDisplayName: string;
}

export async function getCivicDiscordIdentityLinkByWorkspace(
  civicUserId: string,
  workspaceId: string,
  client?: SupabaseClient
): Promise<CivicDiscordIdentityLink | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("civic_discord_identity_links")
    .select("*")
    .eq("civic_user_id", civicUserId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(`[identity-links] Failed to load linked identity: ${error.message}`);
  }

  return data ? mapIdentityLinkRow(data as Record<string, unknown>) : null;
}

export async function upsertCivicDiscordIdentityLink(
  input: UpsertCivicDiscordIdentityLinkInput,
  client?: SupabaseClient
): Promise<CivicDiscordIdentityLink> {
  const supabase = getClient(client);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("civic_discord_identity_links")
    .upsert(
      {
        civic_user_id: input.civicUserId,
        workspace_id: input.workspaceId,
        external_discord_guild_id: input.externalDiscordGuildId,
        external_discord_user_id: input.externalDiscordUserId,
        discord_username: input.discordUsername,
        discord_display_name: input.discordDisplayName,
        updated_at: now,
      },
      {
        onConflict: "civic_user_id,workspace_id",
        ignoreDuplicates: false,
      }
    )
    .select("*")
    .single();

  if (error) {
    throw new Error(`[identity-links] Failed to save linked identity: ${error.message}`);
  }

  return mapIdentityLinkRow(data as Record<string, unknown>);
}
