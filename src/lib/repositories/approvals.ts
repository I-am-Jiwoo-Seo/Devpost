import type { SupabaseClient } from "@supabase/supabase-js";

import type { ApprovalDecision, ApprovalProvider, ApprovalStatus } from "@/lib/contracts/approvals";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toNullableString, toString } from "@/lib/repositories/row-helpers";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapApprovalProvider(value: unknown): ApprovalProvider {
  if (value === "civic" || value === "manual") {
    return value;
  }

  return "manual";
}

function mapApprovalStatus(value: unknown): ApprovalStatus {
  if (value === "approved" || value === "rejected") {
    return value;
  }

  return "approved";
}

function mapApprovalDecisionRow(row: Record<string, unknown>): ApprovalDecision {
  return {
    id: toString(row.id),
    taskId: toString(row.task_id),
    workspaceId: toString(row.workspace_id),
    actorId: toString(row.actor_id),
    provider: mapApprovalProvider(row.provider),
    status: mapApprovalStatus(row.status),
    rationale: toNullableString(row.rationale),
    createdAt: toString(row.created_at),
  };
}

export interface CreateApprovalDecisionInput {
  taskId: string;
  workspaceId: string;
  actorId: string;
  provider: ApprovalProvider;
  status: ApprovalStatus;
  rationale?: string | null;
}

export async function listApprovalDecisionsByTaskIds(
  taskIds: string[],
  client?: SupabaseClient
): Promise<ApprovalDecision[]> {
  if (!taskIds.length) {
    return [];
  }

  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("approval_decisions")
    .select("*")
    .in("task_id", taskIds)
    .order("created_at");

  if (error) {
    throw new Error(`[approvals] Failed to load approval decisions: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapApprovalDecisionRow(row as Record<string, unknown>)
  );
}

export async function createApprovalDecision(
  input: CreateApprovalDecisionInput,
  client?: SupabaseClient
): Promise<ApprovalDecision> {
  const supabase = getClient(client);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("approval_decisions")
    .insert({
      task_id: input.taskId,
      workspace_id: input.workspaceId,
      actor_id: input.actorId,
      provider: input.provider,
      status: input.status,
      rationale: input.rationale ?? null,
      created_at: now,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`[approvals] Failed to create approval decision: ${error.message}`);
  }

  return mapApprovalDecisionRow(data as Record<string, unknown>);
}
