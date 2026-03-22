"use client";

import { useUser } from "@civic/auth/react";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { KanbanBoard } from "@/components/kanban/kanban-board";
import { TaskDetailDrawer } from "@/components/task/task-detail-drawer";
import { getBoardStats, getSelectedChannels } from "@/lib/board-selectors";
import { Artifact, Board, Task, TimelineEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BoardDashboardProps {
  board: Board;
  analysisState: "idle" | "loading" | "success" | "error";
  lastAnalysisLabel: string;
}

interface TaskActionResponse {
  error?: string;
  taskId: string;
  status: Task["status"];
  latestUpdate: string;
  executionStatus: string | null;
  artifacts?: Artifact[];
  timelineEvents: TimelineEvent[];
}

type PendingTaskAction = "execute" | "dismiss";

function sortTimeline(events: TimelineEvent[]): TimelineEvent[] {
  return events
    .slice()
    .sort(
      (left, right) =>
        new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime()
    );
}

function mergeArtifacts(existing: Artifact[], next: Artifact[]): Artifact[] {
  const byId = new Map(existing.map((artifact) => [artifact.id, artifact] as const));

  for (const artifact of next) {
    byId.set(artifact.id, artifact);
  }

  return Array.from(byId.values());
}

export function BoardDashboard({ board, analysisState, lastAnalysisLabel }: BoardDashboardProps) {
  const router = useRouter();
  const { user } = useUser();
  const [, startRefreshTransition] = useTransition();
  const [boardState, setBoardState] = useState(board);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    taskId: string;
    action: PendingTaskAction;
  } | null>(null);

  useEffect(() => {
    setBoardState(board);
  }, [board]);

  const selectedTask = boardState.tasks.find((task) => task.id === selectedTaskId) ?? null;
  const stats = getBoardStats(boardState);
  const selectedChannels = getSelectedChannels(boardState);

  const handleTaskAction = async (task: Task, action: PendingTaskAction) => {
    if (pendingAction) {
      return;
    }

    setActionError(null);

    if (!user) {
      setSelectedTaskId(task.id);
      setActionError("Sign in with Civic before you accept or reject tasks.");
      return;
    }

    setPendingAction({ taskId: task.id, action });

    try {
      const response = await fetch(`/api/tasks/${task.id}/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const payload = (await response.json()) as TaskActionResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? "Task action failed.");
      }

      setBoardState((current) => ({
        ...current,
        tasks: current.tasks.map((item) => {
          if (item.id !== task.id) {
            return item;
          }

          return {
            ...item,
            status: payload.status,
            latestUpdate: payload.latestUpdate,
            executionStatus: payload.executionStatus ?? undefined,
            outputs: mergeArtifacts(item.outputs, payload.artifacts ?? []),
            timeline: sortTimeline([
              ...item.timeline.filter(
                (event) => !payload.timelineEvents.some((nextEvent) => nextEvent.id === event.id)
              ),
              ...payload.timelineEvents,
            ]),
          };
        }),
      }));

      startRefreshTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Task action failed.");
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <section className="space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-slate-950">Workflow</h2>
          <p className="text-sm text-slate-500">
            AI monitoring {selectedChannels.length} channels | {stats.totalTasks} active signals | {lastAnalysisLabel}
          </p>
          {actionError ? (
            <p className="text-sm text-rose-600">{actionError}</p>
          ) : null}
        </div>
        <div
          className={cn(
            "transition-all duration-300",
            analysisState === "loading" && "opacity-80 saturate-[0.96]",
            analysisState === "success" && "animate-in fade-in-0 duration-300"
          )}
        >
          <KanbanBoard
            board={boardState}
            onSelectTask={(task) => setSelectedTaskId(task.id)}
            onAcceptTask={(task) => handleTaskAction(task, "execute")}
            onRejectTask={(task) => handleTaskAction(task, "dismiss")}
            pendingActionTaskId={pendingAction?.taskId ?? null}
            pendingActionType={pendingAction?.action ?? null}
          />
        </div>
      </section>

      <TaskDetailDrawer
        board={boardState}
        task={selectedTask}
        open={Boolean(selectedTask)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTaskId(null);
          }
        }}
        onExecuteTask={(task) => handleTaskAction(task, "execute")}
        onDismissTask={(task) => handleTaskAction(task, "dismiss")}
        pendingActionTaskId={pendingAction?.taskId ?? null}
        pendingActionType={pendingAction?.action ?? null}
        actionError={actionError}
      />
    </div>
  );
}
