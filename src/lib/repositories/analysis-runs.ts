import type { SupabaseClient } from "@supabase/supabase-js";

import type { AnalysisRun } from "@/lib/contracts/analysis";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toNullableString, toString } from "@/lib/repositories/row-helpers";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapAnalysisRunRow(row: Record<string, unknown>): AnalysisRun {
  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    provider: row.provider === "gemini" ? "gemini" : "system",
    model: toString(row.model),
    status:
      row.status === "queued" ||
      row.status === "running" ||
      row.status === "completed" ||
      row.status === "failed"
        ? row.status
        : "failed",
    promptVersion: toNullableString(row.prompt_version),
    errorMessage: toNullableString(row.error_message),
    startedAt: toNullableString(row.started_at),
    completedAt: toNullableString(row.completed_at),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

export interface CreateAnalysisRunInput {
  workspaceId: string;
  provider: AnalysisRun["provider"];
  model: string;
  status: AnalysisRun["status"];
  promptVersion: string | null;
  startedAt: string | null;
}

export async function getLatestCompletedAnalysisRunByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<AnalysisRun | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("analysis_runs")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("status", "completed")
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(
      `[analysis-runs] Failed to load latest completed run for workspace ${workspaceId}: ${error.message}`
    );
  }

  return data ? mapAnalysisRunRow(data as Record<string, unknown>) : null;
}

export async function getRecentRunningAnalysisRunByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<AnalysisRun | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("analysis_runs")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("status", "running")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(
      `[analysis-runs] Failed to load running run for workspace ${workspaceId}: ${error.message}`
    );
  }

  return data ? mapAnalysisRunRow(data as Record<string, unknown>) : null;
}

export async function createAnalysisRun(
  input: CreateAnalysisRunInput,
  client?: SupabaseClient
): Promise<AnalysisRun> {
  const supabase = getClient(client);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("analysis_runs")
    .insert({
      workspace_id: input.workspaceId,
      provider: input.provider,
      model: input.model,
      status: input.status,
      prompt_version: input.promptVersion,
      started_at: input.startedAt,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`[analysis-runs] Failed to create analysis run: ${error.message}`);
  }

  return mapAnalysisRunRow(data as Record<string, unknown>);
}

export async function updateAnalysisRun(
  analysisRunId: string,
  updates: {
    status: AnalysisRun["status"];
    errorMessage?: string | null;
    completedAt?: string | null;
  },
  client?: SupabaseClient
): Promise<AnalysisRun> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("analysis_runs")
    .update({
      status: updates.status,
      error_message: updates.errorMessage ?? null,
      completed_at: updates.completedAt ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", analysisRunId)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[analysis-runs] Failed to update analysis run ${analysisRunId}: ${error.message}`
    );
  }

  return mapAnalysisRunRow(data as Record<string, unknown>);
}
