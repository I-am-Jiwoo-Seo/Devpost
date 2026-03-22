import type { Board } from "@/lib/types";

import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { mapBoardAggregateToBoard } from "@/lib/mappers/board-mappers";
import {
  getBoardById as getFallbackBoardById,
  getBoards as getFallbackBoards,
} from "@/lib/mock-data";
import { listApprovalDecisionsByTaskIds } from "@/lib/repositories/approvals";
import {
  getWorkspaceContextByWorkspaceId,
  listChannelRolesByWorkspaceId,
  listContextGoalsByWorkspaceId,
} from "@/lib/repositories/context";
import {
  listMessagesByIds,
  listRecentMessagesByWorkspaceId,
} from "@/lib/repositories/messages";
import {
  listTaskArtifactsByTaskIds,
  listTasksByWorkspaceId,
  listTaskSourceLinksByTaskIds,
  listTaskTimelineEventsByTaskIds,
} from "@/lib/repositories/tasks";
import {
  getWorkspaceByRouteKey,
  listWorkspaceChannelsByWorkspaceId,
  listWorkspaceMembersByWorkspaceId,
  listWorkspaces,
} from "@/lib/repositories/workspaces";
import {
  isTaskRelevantToCurrentUser,
} from "@/lib/tasks/resolve-current-user-context";
import { resolveWorkspaceUserContext } from "@/lib/tasks/resolve-workspace-user-context";

function isMissingEnvError(error: unknown) {
  return error instanceof Error && error.message.startsWith("[env]");
}

function logFallback(message: string, error?: unknown) {
  console.warn(`[board-queries] ${message}`);

  if (error) {
    console.warn(error);
  }
}

async function hydrateBoardFromWorkspaceRouteKey(routeKey: string): Promise<Board | null> {
  const workspace = await getWorkspaceByRouteKey(routeKey);

  if (!workspace) {
    return null;
  }

  const workspaceId = workspace.id;
  const [channels, members, context, goals, channelRoles, tasks, recentMessages, civicUser] =
    await Promise.all([
      listWorkspaceChannelsByWorkspaceId(workspaceId),
      listWorkspaceMembersByWorkspaceId(workspaceId),
      getWorkspaceContextByWorkspaceId(workspaceId),
      listContextGoalsByWorkspaceId(workspaceId),
      listChannelRolesByWorkspaceId(workspaceId),
      listTasksByWorkspaceId(workspaceId),
      listRecentMessagesByWorkspaceId(workspaceId, 8),
      getOptionalCivicWorkflowUser().catch(() => null),
    ]);

  const { currentUser } = await resolveWorkspaceUserContext(workspace, members, {
    civicUser,
  });
  const visibleTasks = currentUser
    ? tasks.filter((task) =>
        isTaskRelevantToCurrentUser(
          {
            relevantToUser: task.relevantToUser,
            ownerType: task.ownerType,
            assigneeMemberId: task.assigneeMemberId,
          },
          currentUser
        )
      )
    : tasks;

  const taskIds = visibleTasks.map((task) => task.id);
  const [taskSourceLinks, timelineEvents, artifacts, approvalDecisions] = await Promise.all([
    listTaskSourceLinksByTaskIds(taskIds),
    listTaskTimelineEventsByTaskIds(taskIds),
    listTaskArtifactsByTaskIds(taskIds),
    listApprovalDecisionsByTaskIds(taskIds),
  ]);

  const messageIds = Array.from(new Set(taskSourceLinks.map((link) => link.messageId)));
  const messages = await listMessagesByIds(messageIds);

  if (taskIds.length) {
    console.info(
      `[task-detail] workspace=${workspaceId} tasks=${taskIds.length} source_messages=${messages.length} timeline_events=${timelineEvents.length}`
    );
  }

  return mapBoardAggregateToBoard({
    workspace,
    channels,
    members,
    context,
    goals,
    channelRoles,
    tasks: visibleTasks,
    taskSourceLinks,
    timelineEvents,
    messages,
    recentMessages,
    artifacts,
    approvalDecisions,
  });
}

function getFallbackBoardForRouteKey(routeKey: string): Board | undefined {
  return getFallbackBoardById(routeKey);
}

export async function getBoardsForPage(): Promise<Board[]> {
  try {
    const workspaces = await listWorkspaces();

    if (!workspaces.length) {
      logFallback("No workspaces found in Supabase, using mock fallback for /boards.");
      return getFallbackBoards();
    }

    const hydratedBoards = await Promise.allSettled(
      workspaces.map((workspace) =>
        hydrateBoardFromWorkspaceRouteKey(workspace.slug || workspace.id)
      )
    );

    const usableBoards = hydratedBoards.flatMap((result) => {
      if (result.status === "fulfilled" && result.value) {
        return [result.value];
      }

      if (result.status === "rejected") {
        logFallback("A workspace failed to hydrate for /boards and was skipped.", result.reason);
      }

      return [];
    });

    if (usableBoards.length) {
      return usableBoards;
    }

    logFallback(
      "Supabase workspaces were present but none were usable, using mock fallback for /boards."
    );
    return getFallbackBoards();
  } catch (error) {
    if (isMissingEnvError(error)) {
      throw error;
    }

    logFallback("Failed to load boards from Supabase, using mock fallback for /boards.", error);
    return getFallbackBoards();
  }
}

export async function getBoardForPage(boardId: string): Promise<Board | undefined> {
  try {
    const board = await hydrateBoardFromWorkspaceRouteKey(boardId);

    if (board) {
      return board;
    }

    logFallback(
      `Workspace ${boardId} was not found in Supabase, using fallback board when available.`
    );
    return getFallbackBoardForRouteKey(boardId);
  } catch (error) {
    if (isMissingEnvError(error)) {
      throw error;
    }

    logFallback(
      `Failed to load workspace ${boardId} from Supabase, using fallback board when available.`,
      error
    );
    return getFallbackBoardForRouteKey(boardId);
  }
}

export async function getBoardContextForPage(boardId: string): Promise<Board | undefined> {
  return getBoardForPage(boardId);
}

export async function getBoardPeopleForPage(boardId: string): Promise<Board | undefined> {
  return getBoardForPage(boardId);
}

export async function getBoards(): Promise<Board[]> {
  return getBoardsForPage();
}

export async function getBoardById(boardId: string): Promise<Board | undefined> {
  return getBoardForPage(boardId);
}

// TODO: Milestone 3 should remove the mock fallback after Discord-backed workspaces,
// persisted tasks, and context rows exist in every environment.
// TODO: Later milestones can split lighter board-hub summary reads from full board hydration.
