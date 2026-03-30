import type { SupabaseClient } from "@supabase/supabase-js";

import {
  boardPermissionPolicySchema,
  normalizeBoardPermissionPolicy,
  type BoardPermissionPolicy,
} from "@/lib/boards/permission-policy";
import type { ChannelRole, ContextGoal, Sensitivity, WorkspaceContext } from "@/lib/contracts/context";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toBoolean, toNullableString, toString } from "@/lib/repositories/row-helpers";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapSensitivity(value: unknown): Sensitivity {
  if (value === "Low" || value === "Balanced" || value === "High") {
    return value;
  }

  return "Balanced";
}

function mapWorkspaceContextRow(row: Record<string, unknown>): WorkspaceContext {
  return {
    workspaceId: toString(row.workspace_id),
    projectOverview: toString(row.project_overview),
    contextSummary: toNullableString(row.context_summary),
    contextSummaryUpdatedAt: toNullableString(row.context_summary_updated_at),
    sensitivity: mapSensitivity(row.sensitivity),
    autoGroupRelatedDiscussion: toBoolean(row.auto_group_related_discussion, true),
    suggestActionsAutomatically: toBoolean(row.suggest_actions_automatically, true),
    permissionPolicy: normalizeBoardPermissionPolicy(row.permission_policy),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

function mapContextGoalRow(row: Record<string, unknown>): ContextGoal {
  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    title: toString(row.title),
    dueDate: toNullableString(row.due_date),
    priority:
      row.priority === "low" ||
      row.priority === "medium" ||
      row.priority === "high" ||
      row.priority === "critical"
        ? row.priority
        : "medium",
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

function mapChannelRoleRow(row: Record<string, unknown>): ChannelRole {
  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    channelId: toString(row.channel_id),
    purpose: toString(row.purpose),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

export async function getWorkspaceContextByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<WorkspaceContext | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("workspace_context")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `[context] Failed to load context for workspace ${workspaceId}: ${error.message}`
    );
  }

  return data ? mapWorkspaceContextRow(data as Record<string, unknown>) : null;
}

export async function listContextGoalsByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<ContextGoal[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("context_goals")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at");

  if (error) {
    throw new Error(
      `[context] Failed to load goals for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) =>
    mapContextGoalRow(row as Record<string, unknown>)
  );
}

export async function listChannelRolesByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<ChannelRole[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("channel_roles")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at");

  if (error) {
    throw new Error(
      `[context] Failed to load channel roles for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) =>
    mapChannelRoleRow(row as Record<string, unknown>)
  );
}

export interface UpsertWorkspaceContextInput {
  workspaceId: string;
  projectOverview?: string;
  contextSummary?: string | null;
  contextSummaryUpdatedAt?: string | null;
  sensitivity?: Sensitivity;
  autoGroupRelatedDiscussion?: boolean;
  suggestActionsAutomatically?: boolean;
  permissionPolicy?: BoardPermissionPolicy;
}

export async function upsertWorkspaceContext(
  input: UpsertWorkspaceContextInput,
  client?: SupabaseClient
): Promise<WorkspaceContext> {
  const supabase = getClient(client);
  const now = new Date().toISOString();
  const permissionPolicy = boardPermissionPolicySchema.parse(
    normalizeBoardPermissionPolicy(input.permissionPolicy)
  );

  const payload = {
    workspace_id: input.workspaceId,
    project_overview: input.projectOverview ?? "",
    context_summary: Object.prototype.hasOwnProperty.call(input, "contextSummary")
      ? input.contextSummary ?? null
      : null,
    context_summary_updated_at: Object.prototype.hasOwnProperty.call(
      input,
      "contextSummaryUpdatedAt"
    )
      ? input.contextSummaryUpdatedAt ?? null
      : null,
    sensitivity: input.sensitivity ?? "Balanced",
    auto_group_related_discussion: input.autoGroupRelatedDiscussion ?? true,
    suggest_actions_automatically: input.suggestActionsAutomatically ?? true,
    permission_policy: permissionPolicy,
    updated_at: now,
  };

  const { data, error } = await supabase
    .from("workspace_context")
    .upsert(
      {
        ...payload,
        created_at: now,
      },
      { onConflict: "workspace_id" }
    )
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[context] Failed to upsert context for workspace ${input.workspaceId}: ${error.message}`
    );
  }

  return mapWorkspaceContextRow(data as Record<string, unknown>);
}
