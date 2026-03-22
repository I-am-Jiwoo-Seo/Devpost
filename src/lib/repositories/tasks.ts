import type { SupabaseClient } from "@supabase/supabase-js";

import type { TaskArtifact } from "@/lib/contracts/analysis";
import type {
  ExecutionType,
  SuggestedOutputType,
  TaskRecord,
  TaskOwnerType,
  TaskSourceLink,
  TaskTimelineEvent,
  VerificationType,
} from "@/lib/contracts/tasks";
import {
  toBoolean,
  toNullableString,
  toString,
  toStringArray,
} from "@/lib/repositories/row-helpers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function withTaskStatusMigrationHint(message: string): string {
  const normalized = message.toLowerCase();

  if (
    normalized.includes("tasks_status_check") ||
    normalized.includes("check constraint") ||
    normalized.includes("status")
  ) {
    return `${message} Apply supabase/migrations/0003_task_status_workflow_simplification.sql so the database accepts waiting_approval, executed, and dismissed task statuses.`;
  }

  return message;
}

function mapTaskStatus(value: unknown): TaskRecord["status"] {
  if (value === "waiting_approval" || value === "waiting" || value === "detected") {
    return "waiting_approval";
  }

  if (value === "executed" || value === "in_execution") {
    return "executed";
  }

  if (value === "dismissed") {
    return "dismissed";
  }

  return "waiting_approval";
}

function mapTaskType(value: unknown): TaskRecord["type"] {
  if (
    value === "bug" ||
    value === "task" ||
    value === "deadline" ||
    value === "decision" ||
    value === "idea"
  ) {
    return value;
  }

  return "task";
}

function mapPriority(value: unknown): TaskRecord["priority"] {
  if (
    value === "low" ||
    value === "medium" ||
    value === "high" ||
    value === "critical"
  ) {
    return value;
  }

  return "medium";
}

function mapTaskArtifactKind(value: unknown): TaskArtifact["kind"] {
  if (
    value === "meeting_note" ||
    value === "message_preview" ||
    value === "checklist"
  ) {
    return value;
  }

  return "message_preview";
}

function mapExecutionType(value: unknown): ExecutionType {
  if (value === "automatic" || value === "user_action") {
    return value;
  }

  return "user_action";
}

function mapVerificationType(value: unknown): VerificationType {
  if (value === "none" || value === "civic") {
    return value;
  }

  return "none";
}

function mapSuggestedOutputType(value: unknown): SuggestedOutputType {
  if (
    value === "none" ||
    value === "checklist" ||
    value === "message_preview" ||
    value === "meeting_note"
  ) {
    return value;
  }

  return "none";
}

function mapTaskOwnerType(value: unknown): TaskOwnerType {
  if (
    value === "current_user" ||
    value === "other_person" ||
    value === "shared" ||
    value === "unknown"
  ) {
    return value;
  }

  return "unknown";
}

function mapTaskRow(row: Record<string, unknown>): TaskRecord {
  const requiresVerification = toBoolean(row.requires_verification, false);

  return {
    id: toString(row.id),
    workspaceId: toString(row.workspace_id),
    analysisRunId: toNullableString(row.analysis_run_id),
    title: toString(row.title),
    type: mapTaskType(row.type),
    status: mapTaskStatus(row.status),
    priority: mapPriority(row.priority),
    confidence: typeof row.confidence === "number" ? row.confidence : 0,
    assigneeMemberId: toNullableString(row.assignee_member_id),
    dueDate: toNullableString(row.due_date),
    latestUpdate: toString(row.latest_update),
    executionStatus: toNullableString(row.execution_status),
    executionType: mapExecutionType(row.execution_type),
    requiresVerification,
    verificationType: requiresVerification
      ? mapVerificationType(row.verification_type)
      : "none",
    suggestedOutputType: mapSuggestedOutputType(row.suggested_output_type),
    relevantToUser: toBoolean(row.relevant_to_user, false),
    relevanceReason: toString(row.relevance_reason, ""),
    ownerName: toNullableString(row.owner_name),
    ownerType: mapTaskOwnerType(row.owner_type),
    requiresUserAction: toBoolean(row.requires_user_action, false),
    aiReasoning: toString(row.ai_reasoning),
    whyItMatters: toString(row.why_it_matters),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

function mapTaskSourceLinkRow(row: Record<string, unknown>): TaskSourceLink {
  return {
    id: toString(row.id),
    taskId: toString(row.task_id),
    messageId: toString(row.message_id),
    highlightText: toStringArray(row.highlight_text),
    createdAt: toString(row.created_at),
  };
}

function mapTaskTimelineEventRow(row: Record<string, unknown>): TaskTimelineEvent {
  return {
    id: toString(row.id),
    taskId: toString(row.task_id),
    actorId: toNullableString(row.actor_id),
    title: toString(row.title),
    description: toString(row.description),
    actorLabel: toString(row.actor_label),
    timestamp: toString(row.timestamp),
    createdAt: toString(row.created_at),
  };
}

function mapTaskArtifactRow(row: Record<string, unknown>): TaskArtifact {
  return {
    id: toString(row.id),
    taskId: toString(row.task_id),
    analysisRunId: toNullableString(row.analysis_run_id),
    kind: mapTaskArtifactKind(row.kind),
    title: toString(row.title),
    content: toString(row.content),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

export interface CreateTaskInput {
  workspaceId: string;
  analysisRunId: string | null;
  title: string;
  type: TaskRecord["type"];
  status: TaskRecord["status"];
  priority: TaskRecord["priority"];
  confidence: number;
  latestUpdate: string;
  executionType: TaskRecord["executionType"];
  requiresVerification: TaskRecord["requiresVerification"];
  verificationType: TaskRecord["verificationType"];
  suggestedOutputType: TaskRecord["suggestedOutputType"];
  relevantToUser: boolean;
  relevanceReason: string;
  ownerName: string | null;
  ownerType: TaskRecord["ownerType"];
  requiresUserAction: boolean;
  aiReasoning: string;
  whyItMatters: string;
}

export interface CreateTaskSourceLinkInput {
  taskId: string;
  messageId: string;
  highlightText: string[];
}

export interface CreateTaskTimelineEventInput {
  taskId: string;
  actorId?: string | null;
  title: string;
  description: string;
  actorLabel: string;
  timestamp: string;
}

export interface CreateTaskArtifactInput {
  taskId: string;
  analysisRunId: string | null;
  kind: TaskArtifact["kind"];
  title: string;
  content: string;
}

export async function listTasksByWorkspaceId(
  workspaceId: string,
  client?: SupabaseClient
): Promise<TaskRecord[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at");

  if (error) {
    throw new Error(`[tasks] Failed to load tasks for workspace ${workspaceId}: ${error.message}`);
  }

  return (data ?? []).map((row) => mapTaskRow(row as Record<string, unknown>));
}

export async function getTaskById(
  taskId: string,
  client?: SupabaseClient
): Promise<TaskRecord | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", taskId)
    .maybeSingle();

  if (error) {
    throw new Error(`[tasks] Failed to load task ${taskId}: ${error.message}`);
  }

  return data ? mapTaskRow(data as Record<string, unknown>) : null;
}

export async function listRecentTasksByWorkspaceId(
  workspaceId: string,
  limit = 25,
  client?: SupabaseClient
): Promise<TaskRecord[]> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(Math.max(1, limit));

  if (error) {
    throw new Error(
      `[tasks] Failed to load recent tasks for workspace ${workspaceId}: ${error.message}`
    );
  }

  return (data ?? []).map((row) => mapTaskRow(row as Record<string, unknown>));
}

export async function createTasks(
  inputs: CreateTaskInput[],
  client?: SupabaseClient
): Promise<TaskRecord[]> {
  if (!inputs.length) {
    return [];
  }

  const supabase = getClient(client);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("tasks")
    .insert(
      inputs.map((task) => ({
        workspace_id: task.workspaceId,
        analysis_run_id: task.analysisRunId,
        title: task.title,
        type: task.type,
        status: task.status,
        priority: task.priority,
        confidence: task.confidence,
        assignee_member_id: null,
        due_date: null,
        latest_update: task.latestUpdate,
        execution_status: null,
        execution_type: task.executionType,
        requires_verification: task.requiresVerification,
        verification_type: task.requiresVerification ? task.verificationType : "none",
        suggested_output_type: task.suggestedOutputType,
        relevant_to_user: task.relevantToUser,
        relevance_reason: task.relevanceReason,
        owner_name: task.ownerName,
        owner_type: task.ownerType,
        requires_user_action: task.requiresUserAction,
        ai_reasoning: task.aiReasoning,
        why_it_matters: task.whyItMatters,
        created_at: now,
        updated_at: now,
      }))
    )
    .select("*");

  if (error) {
    throw new Error(
      `[tasks] Failed to create tasks: ${withTaskStatusMigrationHint(error.message)}`
    );
  }

  return (data ?? []).map((row) => mapTaskRow(row as Record<string, unknown>));
}

export async function updateTaskById(
  taskId: string,
  updates: {
    status?: TaskRecord["status"];
    latestUpdate?: string;
    executionStatus?: string | null;
    assigneeMemberId?: string | null;
    dueDate?: string | null;
  },
  client?: SupabaseClient
): Promise<TaskRecord> {
  const supabase = getClient(client);
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.status) {
    payload.status = updates.status;
  }

  if (typeof updates.latestUpdate === "string") {
    payload.latest_update = updates.latestUpdate;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "executionStatus")) {
    payload.execution_status = updates.executionStatus ?? null;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "assigneeMemberId")) {
    payload.assignee_member_id = updates.assigneeMemberId ?? null;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "dueDate")) {
    payload.due_date = updates.dueDate ?? null;
  }

  const { data, error } = await supabase
    .from("tasks")
    .update(payload)
    .eq("id", taskId)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[tasks] Failed to update task ${taskId}: ${withTaskStatusMigrationHint(error.message)}`
    );
  }

  return mapTaskRow(data as Record<string, unknown>);
}

export async function createTaskSourceLinks(
  inputs: CreateTaskSourceLinkInput[],
  client?: SupabaseClient
): Promise<TaskSourceLink[]> {
  if (!inputs.length) {
    return [];
  }

  const supabase = getClient(client);
  const dedupedInputs = Array.from(
    inputs.reduce<Map<string, CreateTaskSourceLinkInput>>((accumulator, input) => {
      const key = `${input.taskId}:${input.messageId}`;
      const existing = accumulator.get(key);

      if (existing) {
        existing.highlightText = Array.from(
          new Set([...existing.highlightText, ...input.highlightText].filter(Boolean))
        );
        return accumulator;
      }

      accumulator.set(key, {
        taskId: input.taskId,
        messageId: input.messageId,
        highlightText: Array.from(new Set(input.highlightText.filter(Boolean))),
      });

      return accumulator;
    }, new Map()).values()
  );

  const taskIds = Array.from(new Set(dedupedInputs.map((input) => input.taskId)));
  const messageIds = Array.from(new Set(dedupedInputs.map((input) => input.messageId)));
  const [{ data: taskRows, error: taskError }, { data: messageRows, error: messageError }] =
    await Promise.all([
      supabase.from("tasks").select("id, workspace_id").in("id", taskIds),
      supabase.from("discord_messages").select("id, workspace_id").in("id", messageIds),
    ]);

  if (taskError) {
    throw new Error(`[tasks] Failed to validate task source links against tasks: ${taskError.message}`);
  }

  if (messageError) {
    throw new Error(
      `[tasks] Failed to validate task source links against Discord messages: ${messageError.message}`
    );
  }

  const taskWorkspaceById = new Map(
    (taskRows ?? []).map((row) => [
      toString((row as Record<string, unknown>).id),
      toString((row as Record<string, unknown>).workspace_id),
    ])
  );
  const messageWorkspaceById = new Map(
    (messageRows ?? []).map((row) => [
      toString((row as Record<string, unknown>).id),
      toString((row as Record<string, unknown>).workspace_id),
    ])
  );
  const validInputs = dedupedInputs.filter((input) => {
    const taskWorkspaceId = taskWorkspaceById.get(input.taskId);
    const messageWorkspaceId = messageWorkspaceById.get(input.messageId);

    return Boolean(
      taskWorkspaceId &&
        messageWorkspaceId &&
        taskWorkspaceId === messageWorkspaceId
    );
  });
  const skippedCount = dedupedInputs.length - validInputs.length;

  if (skippedCount) {
    console.warn(`[tasks] Skipped ${skippedCount} invalid task source links.`);
  }

  if (!validInputs.length) {
    return [];
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("task_source_links")
    .upsert(
      validInputs.map((link) => ({
        task_id: link.taskId,
        message_id: link.messageId,
        highlight_text: link.highlightText,
        created_at: now,
      })),
      {
        onConflict: "task_id,message_id",
        ignoreDuplicates: false,
      }
    )
    .select("*");

  if (error) {
    throw new Error(`[tasks] Failed to create task source links: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapTaskSourceLinkRow(row as Record<string, unknown>)
  );
}

export async function createTaskTimelineEvents(
  inputs: CreateTaskTimelineEventInput[],
  client?: SupabaseClient
): Promise<TaskTimelineEvent[]> {
  if (!inputs.length) {
    return [];
  }

  const supabase = getClient(client);
  const now = new Date().toISOString();
  const dedupedInputs = Array.from(
    inputs.reduce<Map<string, CreateTaskTimelineEventInput>>((accumulator, input) => {
      const key = `${input.taskId}:${input.title}:${input.timestamp}`;

      if (!accumulator.has(key)) {
        accumulator.set(key, input);
      }

      return accumulator;
    }, new Map()).values()
  );
  const { data, error } = await supabase
    .from("task_timeline_events")
    .insert(
      dedupedInputs.map((event) => ({
        task_id: event.taskId,
        actor_id: event.actorId ?? null,
        title: event.title,
        description: event.description,
        actor_label: event.actorLabel,
        timestamp: event.timestamp,
        created_at: now,
      }))
    )
    .select("*");

  if (error) {
    throw new Error(`[tasks] Failed to create task timeline events: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapTaskTimelineEventRow(row as Record<string, unknown>)
  );
}

export async function createTaskArtifacts(
  inputs: CreateTaskArtifactInput[],
  client?: SupabaseClient
): Promise<TaskArtifact[]> {
  if (!inputs.length) {
    return [];
  }

  const supabase = getClient(client);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("task_artifacts")
    .insert(
      inputs.map((artifact) => ({
        task_id: artifact.taskId,
        analysis_run_id: artifact.analysisRunId,
        kind: artifact.kind,
        title: artifact.title,
        content: artifact.content,
        created_at: now,
        updated_at: now,
      }))
    )
    .select("*");

  if (error) {
    throw new Error(`[tasks] Failed to create task artifacts: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapTaskArtifactRow(row as Record<string, unknown>)
  );
}

export async function listTaskSourceLinksByTaskIds(
  taskIds: string[],
  client?: SupabaseClient
): Promise<TaskSourceLink[]> {
  if (!taskIds.length) {
    return [];
  }

  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("task_source_links")
    .select("*")
    .in("task_id", taskIds)
    .order("created_at");

  if (error) {
    throw new Error(`[tasks] Failed to load task source links: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapTaskSourceLinkRow(row as Record<string, unknown>)
  );
}

export async function listTaskTimelineEventsByTaskIds(
  taskIds: string[],
  client?: SupabaseClient
): Promise<TaskTimelineEvent[]> {
  if (!taskIds.length) {
    return [];
  }

  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("task_timeline_events")
    .select("*")
    .in("task_id", taskIds)
    .order("timestamp");

  if (error) {
    throw new Error(`[tasks] Failed to load task timeline events: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapTaskTimelineEventRow(row as Record<string, unknown>)
  );
}

export async function listTaskArtifactsByTaskIds(
  taskIds: string[],
  client?: SupabaseClient
): Promise<TaskArtifact[]> {
  if (!taskIds.length) {
    return [];
  }

  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("task_artifacts")
    .select("*")
    .in("task_id", taskIds)
    .order("created_at");

  if (error) {
    throw new Error(`[tasks] Failed to load task artifacts: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    mapTaskArtifactRow(row as Record<string, unknown>)
  );
}
