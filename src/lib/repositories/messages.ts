import type { SupabaseClient } from "@supabase/supabase-js";

import type { DiscordMessage } from "@/lib/contracts/messages";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toJsonRecord, toNullableString, toString } from "@/lib/repositories/row-helpers";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapMessageRow(row: Record<string, unknown>): DiscordMessage {
  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    channelId: toString(row.channel_id),
    externalMessageId: toNullableString(row.external_message_id),
    externalAuthorId: toNullableString(row.external_author_id),
    authorDisplayName: toString(row.author_display_name),
    content: toString(row.content),
    timestamp: toString(row.timestamp),
    rawPayload: toJsonRecord(row.raw_payload),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

function hasMessageChanged(existing: DiscordMessage, next: PersistDiscordMessageInput): boolean {
  return (
    existing.channelId !== next.channelId ||
    existing.externalAuthorId !== next.externalAuthorId ||
    existing.authorDisplayName !== next.authorDisplayName ||
    existing.content !== next.content ||
    existing.timestamp !== next.timestamp ||
    JSON.stringify(existing.rawPayload ?? {}) !== JSON.stringify(next.rawPayload)
  );
}

export interface PersistDiscordMessageInput {
  workspaceId: string;
  channelId: string;
  externalMessageId: string;
  externalAuthorId: string | null;
  authorDisplayName: string;
  content: string;
  timestamp: string;
  rawPayload: Record<string, unknown>;
}

export interface SyncDiscordMessagesResult {
  inserted: DiscordMessage[];
  updated: DiscordMessage[];
  skippedDuplicates: number;
}

export async function listMessagesByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<DiscordMessage[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("discord_messages")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("timestamp", { ascending: false });

  if (error) {
    throw new Error(
      `[messages] Failed to load messages for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) => mapMessageRow(row as Record<string, unknown>));
}

export async function listMessagesByIds(
  messageIds: string[],
  client?: SupabaseClient
): Promise<DiscordMessage[]> {
  if (!messageIds.length) {
    return [];
  }

  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("discord_messages")
    .select("*")
    .in("id", messageIds);

  if (error) {
    throw new Error(`[messages] Failed to load linked messages: ${error.message}`);
  }

  return (data ?? []).map((row) => mapMessageRow(row as Record<string, unknown>));
}

export async function listRecentMessagesByWorkspaceId(
  workspaceId: string,
  limit = 8,
  client?: SupabaseClient
): Promise<DiscordMessage[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("discord_messages")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("timestamp", { ascending: false })
    .limit(Math.max(1, limit));

  if (error) {
    throw new Error(
      `[messages] Failed to load recent messages for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) => mapMessageRow(row as Record<string, unknown>));
}

export async function listRecentMessagesByWorkspaceChannelId(
  workspaceId: string,
  channelId: string,
  limit = 40,
  client?: SupabaseClient
): Promise<DiscordMessage[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("discord_messages")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("channel_id", channelId)
    .order("timestamp", { ascending: false })
    .limit(Math.max(1, limit));

  if (error) {
    throw new Error(
      `[messages] Failed to load recent messages for channel ${channelId} in workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) => mapMessageRow(row as Record<string, unknown>));
}

export async function listRecentMessagesForAnalysisByWorkspaceId(
  workspaceId: string,
  options?: {
    limit?: number;
    createdAfter?: string | null;
  },
  client?: SupabaseClient
): Promise<DiscordMessage[]> {
  const supabase = getClient(client);
  const limit = Math.max(1, options?.limit ?? 100);
  let query = supabase
    .from("discord_messages")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (options?.createdAfter) {
    query = query.gt("created_at", options.createdAfter);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(
      `[messages] Failed to load analysis messages for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) => mapMessageRow(row as Record<string, unknown>));
}

export async function syncDiscordMessages(
  inputs: PersistDiscordMessageInput[],
  client?: SupabaseClient
): Promise<SyncDiscordMessagesResult> {
  if (!inputs.length) {
    return { inserted: [], updated: [], skippedDuplicates: 0 };
  }

  const supabase = getClient(client);
  const workspaceId = inputs[0]?.workspaceId;
  const externalMessageIds = Array.from(new Set(inputs.map((message) => message.externalMessageId)));

  const { data: existingRows, error: existingError } = await supabase
    .from("discord_messages")
    .select("*")
    .eq("workspace_id", workspaceId)
    .in("external_message_id", externalMessageIds);

  if (existingError) {
    throw new Error(
      `[messages] Failed to check existing Discord messages for workspace ${workspaceId}: ${existingError.message}`
    );
  }

  const existingMessages = (existingRows ?? []).map((row) => mapMessageRow(row as Record<string, unknown>));
  const existingByExternalId = new Map(
    existingMessages
      .filter((message) => Boolean(message.externalMessageId))
      .map((message) => [message.externalMessageId as string, message])
  );

  const now = new Date().toISOString();
  const rowsToInsert = inputs
    .filter((message) => !existingByExternalId.has(message.externalMessageId))
    .map((message) => ({
      workspace_id: message.workspaceId,
      channel_id: message.channelId,
      external_message_id: message.externalMessageId,
      external_author_id: message.externalAuthorId,
      author_display_name: message.authorDisplayName,
      content: message.content,
      timestamp: message.timestamp,
      raw_payload: message.rawPayload,
      created_at: now,
      updated_at: now,
    }));

  const updates = inputs.filter((message) => {
    const existing = existingByExternalId.get(message.externalMessageId);
    return existing ? hasMessageChanged(existing, message) : false;
  });

  const insertedPromise = rowsToInsert.length
    ? supabase.from("discord_messages").insert(rowsToInsert).select("*")
    : Promise.resolve({ data: [], error: null });

  const updatedPromise = Promise.all(
    updates.map(async (message) => {
      const existing = existingByExternalId.get(message.externalMessageId);

      if (!existing) {
        return null;
      }

      const { data, error } = await supabase
        .from("discord_messages")
        .update({
          channel_id: message.channelId,
          external_author_id: message.externalAuthorId,
          author_display_name: message.authorDisplayName,
          content: message.content,
          timestamp: message.timestamp,
          raw_payload: message.rawPayload,
          updated_at: now,
        })
        .eq("id", existing.id)
        .select("*")
        .single();

      if (error) {
        throw new Error(
          `[messages] Failed to update Discord message ${existing.id}: ${error.message}`
        );
      }

      return mapMessageRow(data as Record<string, unknown>);
    })
  );

  const [insertedResult, updatedRows] = await Promise.all([insertedPromise, updatedPromise]);

  if (insertedResult.error) {
    throw new Error(`[messages] Failed to insert Discord messages: ${insertedResult.error.message}`);
  }

  return {
    inserted: (insertedResult.data ?? []).map((row) => mapMessageRow(row as Record<string, unknown>)),
    updated: updatedRows.filter((row): row is DiscordMessage => row !== null),
    skippedDuplicates:
      inputs.length -
      ((insertedResult.data ?? []).length + updatedRows.filter((row) => row !== null).length),
  };
}

export async function countMessagesByChannelId(
  channelId: string,
  client?: SupabaseClient
): Promise<number> {
  const supabase = getClient(client);
  const { count, error } = await supabase
    .from("discord_messages")
    .select("*", { count: "exact", head: true })
    .eq("channel_id", channelId);

  if (error) {
    throw new Error(
      `[messages] Failed to count messages for channel ${channelId}: ${error.message}`
    );
  }

  return count ?? 0;
}
