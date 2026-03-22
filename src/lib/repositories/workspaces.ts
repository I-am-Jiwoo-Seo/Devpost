import type { SupabaseClient } from "@supabase/supabase-js";

import type { Workspace, WorkspaceCategory, WorkspaceChannel, WorkspaceMember } from "@/lib/contracts/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toBoolean, toNullableString, toNumber, toString } from "@/lib/repositories/row-helpers";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapWorkspaceCategory(value: unknown): WorkspaceCategory {
  if (
    value === "hackathon" ||
    value === "university" ||
    value === "coursework" ||
    value === "general"
  ) {
    return value;
  }

  return "general";
}

function mapWorkspaceRow(row: Record<string, unknown>): Workspace {
  return {
    id: toString(row.id),
    slug: toString(row.slug, toString(row.id)),
    name: toString(row.name),
    subtitle: toString(row.subtitle),
    aiSummary: toString(row.ai_summary),
    serverIcon: toString(row.server_icon),
    category: mapWorkspaceCategory(row.category),
    externalDiscordGuildId: toNullableString(row.external_discord_guild_id),
    lastSyncedAt: toNullableString(row.last_synced_at),
    lastMessageAt: toNullableString(row.last_message_at),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

function mapWorkspaceChannelRow(row: Record<string, unknown>): WorkspaceChannel {
  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    externalDiscordChannelId: toNullableString(row.external_discord_channel_id),
    name: toString(row.name),
    purpose: toString(row.purpose),
    linkedMessageCount: toNumber(row.linked_message_count),
    isSelected: toBoolean(row.is_selected),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

function mapWorkspaceMemberRow(row: Record<string, unknown>): WorkspaceMember {
  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    externalDiscordUserId: toNullableString(row.external_discord_user_id),
    name: toString(row.name),
    role: toString(row.role),
    avatarFallback: toString(row.avatar_fallback),
    focus: toString(row.focus),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

export interface UpsertWorkspaceChannelInput {
  workspaceId: string;
  externalDiscordChannelId: string;
  name: string;
  purpose?: string;
  isSelected?: boolean;
}

export interface CreateWorkspaceInput {
  slug: string;
  name: string;
  subtitle?: string;
  aiSummary?: string;
  serverIcon?: string;
  category?: WorkspaceCategory;
  externalDiscordGuildId?: string | null;
}

export interface UpdateWorkspaceDiscordMetadataInput {
  workspaceId: string;
  externalDiscordGuildId?: string | null;
  lastSyncedAt?: string | null;
  lastMessageAt?: string | null;
}

export async function listWorkspaces(client?: SupabaseClient): Promise<Workspace[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase.from("workspaces").select("*").order("name");

  if (error) {
    throw new Error(`[workspaces] Failed to list workspaces: ${error.message}`);
  }

  return (data ?? []).map((row) => mapWorkspaceRow(row as Record<string, unknown>));
}

export async function getWorkspaceById(
  workspaceId: string,
  client?: SupabaseClient
): Promise<Workspace | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(`[workspaces] Failed to load workspace ${workspaceId}: ${error.message}`);
  }

  return data ? mapWorkspaceRow(data as Record<string, unknown>) : null;
}

export async function getWorkspaceBySlug(
  slug: string,
  client?: SupabaseClient
): Promise<Workspace | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`[workspaces] Failed to load workspace slug ${slug}: ${error.message}`);
  }

  return data ? mapWorkspaceRow(data as Record<string, unknown>) : null;
}

export async function getWorkspaceByExternalDiscordGuildId(
  externalDiscordGuildId: string,
  client?: SupabaseClient
): Promise<Workspace | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("external_discord_guild_id", externalDiscordGuildId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `[workspaces] Failed to load workspace for guild ${externalDiscordGuildId}: ${error.message}`
    );
  }

  return data ? mapWorkspaceRow(data as Record<string, unknown>) : null;
}

function looksLikeUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

export async function getWorkspaceByRouteKey(
  routeKey: string,
  client?: SupabaseClient
): Promise<Workspace | null> {
  if (looksLikeUuid(routeKey)) {
    return getWorkspaceById(routeKey, client);
  }

  return getWorkspaceBySlug(routeKey, client);
}

export async function createWorkspace(
  input: CreateWorkspaceInput,
  client?: SupabaseClient
): Promise<Workspace> {
  const supabase = getClient(client);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("workspaces")
    .insert({
      slug: input.slug,
      name: input.name,
      subtitle: input.subtitle ?? "",
      ai_summary: input.aiSummary ?? "",
      server_icon: input.serverIcon ?? "",
      category: input.category ?? "general",
      external_discord_guild_id: input.externalDiscordGuildId ?? null,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`[workspaces] Failed to create workspace: ${error.message}`);
  }

  return mapWorkspaceRow(data as Record<string, unknown>);
}

export async function updateWorkspaceById(
  workspaceId: string,
  updates: {
    slug?: string;
    name?: string;
    subtitle?: string;
    aiSummary?: string;
    serverIcon?: string;
    category?: WorkspaceCategory;
    externalDiscordGuildId?: string | null;
  },
  client?: SupabaseClient
): Promise<Workspace> {
  const supabase = getClient(client);
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof updates.slug === "string") {
    payload.slug = updates.slug;
  }

  if (typeof updates.name === "string") {
    payload.name = updates.name;
  }

  if (typeof updates.subtitle === "string") {
    payload.subtitle = updates.subtitle;
  }

  if (typeof updates.aiSummary === "string") {
    payload.ai_summary = updates.aiSummary;
  }

  if (typeof updates.serverIcon === "string") {
    payload.server_icon = updates.serverIcon;
  }

  if (typeof updates.category === "string") {
    payload.category = updates.category;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "externalDiscordGuildId")) {
    payload.external_discord_guild_id = updates.externalDiscordGuildId ?? null;
  }

  const { data, error } = await supabase
    .from("workspaces")
    .update(payload)
    .eq("id", workspaceId)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[workspaces] Failed to update workspace ${workspaceId}: ${error.message}`
    );
  }

  return mapWorkspaceRow(data as Record<string, unknown>);
}

export async function listWorkspaceChannelsByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<WorkspaceChannel[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspace_channels")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("name");

  if (error) {
    throw new Error(
      `[workspaces] Failed to load channels for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) =>
    mapWorkspaceChannelRow(row as Record<string, unknown>)
  );
}

export async function listWorkspaceMembersByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<WorkspaceMember[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspace_members")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("name");

  if (error) {
    throw new Error(
      `[workspaces] Failed to load members for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) =>
    mapWorkspaceMemberRow(row as Record<string, unknown>)
  );
}

export async function getWorkspaceChannelByExternalId(
  workspaceId: string,
  externalDiscordChannelId: string,
  client?: SupabaseClient
): Promise<WorkspaceChannel | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspace_channels")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("external_discord_channel_id", externalDiscordChannelId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `[workspaces] Failed to load channel ${externalDiscordChannelId} for workspace ${workspaceId}: ${error.message}`
    );
  }

  return data ? mapWorkspaceChannelRow(data as Record<string, unknown>) : null;
}

export async function upsertWorkspaceChannelByExternalId(
  input: UpsertWorkspaceChannelInput,
  client?: SupabaseClient
): Promise<WorkspaceChannel> {
  const supabase = getClient(client);
  const existingChannel = await getWorkspaceChannelByExternalId(
    input.workspaceId,
    input.externalDiscordChannelId,
    supabase
  );

  const now = new Date().toISOString();

  if (existingChannel) {
    const { data, error } = await supabase
      .from("workspace_channels")
      .update({
        name: input.name,
        purpose: input.purpose ?? existingChannel.purpose,
        is_selected: input.isSelected ?? existingChannel.isSelected,
        updated_at: now,
      })
      .eq("id", existingChannel.id)
      .select("*")
      .single();

    if (error) {
      throw new Error(
        `[workspaces] Failed to update channel ${existingChannel.id}: ${error.message}`
      );
    }

    return mapWorkspaceChannelRow(data as Record<string, unknown>);
  }

  const { data, error } = await supabase
    .from("workspace_channels")
    .insert({
      workspace_id: input.workspaceId,
      external_discord_channel_id: input.externalDiscordChannelId,
      name: input.name,
      purpose: input.purpose ?? "",
      linked_message_count: 0,
      is_selected: input.isSelected ?? true,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[workspaces] Failed to create channel ${input.externalDiscordChannelId}: ${error.message}`
    );
  }

  return mapWorkspaceChannelRow(data as Record<string, unknown>);
}

export async function updateWorkspaceChannelLinkedMessageCount(
  channelId: string,
  linkedMessageCount: number,
  client?: SupabaseClient
): Promise<WorkspaceChannel> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspace_channels")
    .update({
      linked_message_count: linkedMessageCount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", channelId)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[workspaces] Failed to update linked message count for channel ${channelId}: ${error.message}`
    );
  }

  return mapWorkspaceChannelRow(data as Record<string, unknown>);
}

export async function updateWorkspaceChannelSelectionState(
  channelId: string,
  isSelected: boolean,
  client?: SupabaseClient
): Promise<WorkspaceChannel> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspace_channels")
    .update({
      is_selected: isSelected,
      updated_at: new Date().toISOString(),
    })
    .eq("id", channelId)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[workspaces] Failed to update selection state for channel ${channelId}: ${error.message}`
    );
  }

  return mapWorkspaceChannelRow(data as Record<string, unknown>);
}

export async function updateWorkspaceDiscordMetadata(
  input: UpdateWorkspaceDiscordMetadataInput,
  client?: SupabaseClient
): Promise<Workspace> {
  const supabase = getClient(client);
  const updates: Record<string, string | null> = {
    updated_at: new Date().toISOString(),
  };

  if (input.externalDiscordGuildId !== undefined) {
    updates.external_discord_guild_id = input.externalDiscordGuildId;
  }

  if (input.lastSyncedAt !== undefined) {
    updates.last_synced_at = input.lastSyncedAt;
  }

  if (input.lastMessageAt !== undefined) {
    updates.last_message_at = input.lastMessageAt;
  }

  const { data, error } = await supabase
    .from("workspaces")
    .update(updates)
    .eq("id", input.workspaceId)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[workspaces] Failed to update Discord metadata for workspace ${input.workspaceId}: ${error.message}`
    );
  }

  return mapWorkspaceRow(data as Record<string, unknown>);
}
