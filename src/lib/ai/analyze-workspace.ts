import { toAnalyzeMessages } from "@/lib/ai/messages";
import { extractTaskProposals } from "@/lib/ai/task-extraction";
import { TASK_EXTRACTION_PROMPT_VERSION } from "@/lib/ai/prompt-builder";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getAnalyzeAiEnv } from "@/lib/env";
import { getLatestCompletedAnalysisRunByWorkspaceId, getRecentRunningAnalysisRunByWorkspaceId, createAnalysisRun, updateAnalysisRun } from "@/lib/repositories/analysis-runs";
import { listRecentMessagesForAnalysisByWorkspaceId } from "@/lib/repositories/messages";
import { createTaskSourceLinks, createTasks, createTaskTimelineEvents, listRecentTasksByWorkspaceId } from "@/lib/repositories/tasks";
import {
  listWorkspaceChannelsByWorkspaceId,
  listWorkspaceMembersByWorkspaceId,
  getWorkspaceByRouteKey,
} from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveWorkspaceUserContext } from "@/lib/tasks/resolve-workspace-user-context";

const ANALYZE_MESSAGE_LIMIT = 120;
const ANALYZE_RUNNING_WINDOW_MS = 1000 * 60 * 5;

export interface AnalyzeWorkspaceResult {
  workspaceId: string;
  analysisRunId: string | null;
  messagesLoaded: number;
  proposalsReturned: number;
  tasksInserted: number;
  sourceLinksInserted: number;
  skipped: boolean;
  summary: string;
  completedAt: string | null;
}

function normalizeTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function buildLatestUpdate(sourceCount: number): string {
  const label = `${sourceCount} ${sourceCount === 1 ? "source message" : "source messages"}`;
  return `Prepared from ${label} and waiting for approval.`;
}

function toHighlightText(content: string): string[] {
  const trimmed = content.trim();

  if (!trimmed) {
    return [];
  }

  if (trimmed.length <= 180) {
    return [trimmed];
  }

  return [`${trimmed.slice(0, 177)}...`];
}

function buildDetectedEventDescription(sourceCount: number, model: string): string {
  const sourceLabel = `${sourceCount} ${sourceCount === 1 ? "grounding message" : "grounding messages"}`;
  return `${model} prepared this task from ${sourceLabel} and queued it for review during the latest analysis run.`;
}

function buildAnalysisCompletedDescription(priority: string, confidence: number): string {
  return `The analysis run completed and queued this task for approval with ${priority} priority and ${Math.round(
    confidence * 100
  )}% confidence.`;
}

export async function analyzeWorkspace(
  workspaceRouteKey: string,
  options?: {
    civicUser?: CivicWorkflowUser | null;
    currentUserName?: string | null;
    currentUserAliases?: string[] | null;
  }
): Promise<AnalyzeWorkspaceResult> {
  const supabase = createSupabaseServerClient();
  const workspace = await getWorkspaceByRouteKey(workspaceRouteKey, supabase);

  if (!workspace) {
    throw new Error(`[analyze] Workspace ${workspaceRouteKey} was not found.`);
  }

  const runningRun = await getRecentRunningAnalysisRunByWorkspaceId(workspace.id, supabase);

  if (
    runningRun?.startedAt &&
    Date.now() - new Date(runningRun.startedAt).getTime() < ANALYZE_RUNNING_WINDOW_MS
  ) {
    throw new Error("[analyze] An analysis run is already in progress for this workspace.");
  }

  const latestCompletedRun = await getLatestCompletedAnalysisRunByWorkspaceId(workspace.id, supabase);
  const [channels, members, recentMessages, recentTasks] = await Promise.all([
    listWorkspaceChannelsByWorkspaceId(workspace.id, supabase),
    listWorkspaceMembersByWorkspaceId(workspace.id, supabase),
    listRecentMessagesForAnalysisByWorkspaceId(
      workspace.id,
      {
        limit: ANALYZE_MESSAGE_LIMIT,
        createdAfter: latestCompletedRun?.completedAt ?? null,
      },
      supabase
    ),
    listRecentTasksByWorkspaceId(workspace.id, 30, supabase),
  ]);

  const analyzeMessages = toAnalyzeMessages(recentMessages, channels).sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
  );
  const { currentUser, usedLinkedIdentity } = await resolveWorkspaceUserContext(
    workspace,
    members,
    {
      civicUser: options?.civicUser ?? null,
      fallbackName: options?.currentUserName,
      fallbackAliases: options?.currentUserAliases ?? undefined,
      client: supabase,
    }
  );

  console.info(`[analyze] started workspace=${workspace.id} routeKey=${workspaceRouteKey}`);
  console.info(`[analyze] loaded messages=${analyzeMessages.length}`);
  console.info(
    `[analyze] current user resolved=${currentUser?.displayName ?? "none"} aliases=${currentUser?.aliases.join("|") ?? "none"}`
  );
  console.info(
    `[analyze] linked identity ${usedLinkedIdentity ? "resolved" : "fallback"} workspace=${workspace.id}`
  );

  if (!analyzeMessages.length) {
    return {
      workspaceId: workspace.id,
      analysisRunId: null,
      messagesLoaded: 0,
      proposalsReturned: 0,
      tasksInserted: 0,
      sourceLinksInserted: 0,
      skipped: true,
      summary: "No new analyzable source messages since the last completed run.",
      completedAt: null,
    };
  }

  const { GEMINI_MODEL } = getAnalyzeAiEnv();
  const analysisRun = await createAnalysisRun(
    {
      workspaceId: workspace.id,
      provider: "gemini",
      model: GEMINI_MODEL,
      status: "running",
      promptVersion: TASK_EXTRACTION_PROMPT_VERSION,
      startedAt: new Date().toISOString(),
    },
    supabase
  );

  try {
    const extraction = await extractTaskProposals(analyzeMessages, currentUser);
    console.info(`[analyze] proposals returned=${extraction.proposals.length}`);

    const recentTaskTitles = new Set(
      recentTasks.map((task) => normalizeTitle(task.title))
    );

    const relevantProposals = currentUser
      ? extraction.proposals.filter((proposal) => proposal.relevantToUser)
      : extraction.proposals;
    const proposalsToInsert = relevantProposals.filter(
      (proposal) => !recentTaskTitles.has(normalizeTitle(proposal.title))
    );

    console.info(
      `[analyze] proposals kept=${relevantProposals.length} discarded=${extraction.proposals.length - relevantProposals.length}`
    );

    const createdTasks = await createTasks(
      proposalsToInsert.map((proposal) => ({
        workspaceId: workspace.id,
        analysisRunId: analysisRun.id,
        title: proposal.title,
        type: proposal.type,
        status: "waiting_approval",
        priority: proposal.priority,
        confidence: proposal.confidence,
        latestUpdate: buildLatestUpdate(proposal.sourceMessageIds.length),
        executionType: proposal.executionType,
        requiresVerification: proposal.requiresVerification,
        verificationType: proposal.requiresVerification
          ? proposal.verificationType
          : "none",
        suggestedOutputType: proposal.suggestedOutputType,
        relevantToUser: currentUser ? proposal.relevantToUser : true,
        relevanceReason: proposal.relevanceReason,
        ownerName: proposal.ownerName,
        ownerType: proposal.ownerType,
        requiresUserAction: proposal.requiresUserAction,
        aiReasoning: proposal.aiReasoning,
        whyItMatters: proposal.whyItMatters,
      })),
      supabase
    );

    const messageById = new Map(analyzeMessages.map((message) => [message.id, message] as const));
    const sourceLinks = await createTaskSourceLinks(
      createdTasks.flatMap((task, index) => {
        const proposal = proposalsToInsert[index];

        if (!proposal) {
          return [];
        }

        return proposal.sourceMessageIds.flatMap((messageId) => {
          const message = messageById.get(messageId);

          if (!message) {
            return [];
          }

          return [
            {
              taskId: task.id,
              messageId: message.id,
              highlightText: toHighlightText(message.content),
            },
          ];
        });
      }),
      supabase
    );

    const completedAt = new Date().toISOString();
    const timelineEvents = await createTaskTimelineEvents(
      createdTasks.flatMap((task, index) => {
        const proposal = proposalsToInsert[index];

        if (!proposal) {
          return [];
        }

        return [
          {
            taskId: task.id,
            title: "Task queued for approval",
            description: buildDetectedEventDescription(
              proposal.sourceMessageIds.length,
              extraction.model
            ),
            actorLabel: "Gemini",
            timestamp: task.createdAt,
          },
          {
            taskId: task.id,
            title: "Analysis run completed",
            description: buildAnalysisCompletedDescription(
              task.priority,
              task.confidence
            ),
            actorLabel: "System",
            timestamp: completedAt,
          },
        ];
      }),
      supabase
    );
    await updateAnalysisRun(
      analysisRun.id,
      {
        status: "completed",
        completedAt,
      },
      supabase
    );

    console.info(`[analyze] tasks inserted=${createdTasks.length}`);
    console.info(`[analyze] source links inserted=${sourceLinks.length}`);
    console.info(`[analyze] timeline events inserted=${timelineEvents.length}`);

    return {
      workspaceId: workspace.id,
      analysisRunId: analysisRun.id,
      messagesLoaded: analyzeMessages.length,
      proposalsReturned: extraction.proposals.length,
      tasksInserted: createdTasks.length,
      sourceLinksInserted: sourceLinks.length,
      skipped: false,
      summary:
        extraction.summary.trim() ||
        (createdTasks.length
          ? `Generated ${createdTasks.length} task proposals from recent workspace signals.`
          : "No new task proposals were inserted after duplicate filtering."),
      completedAt,
    };
  } catch (error) {
    console.error("[analyze] failed", error);

    await updateAnalysisRun(
      analysisRun.id,
      {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown analysis failure",
        completedAt: new Date().toISOString(),
      },
      supabase
    );

    throw error;
  }
}
