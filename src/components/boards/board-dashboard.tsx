"use client";

import { useState } from "react";

import { KanbanBoard } from "@/components/kanban/kanban-board";
import { TaskDetailDrawer } from "@/components/task/task-detail-drawer";
import { getBoardStats, getSelectedChannels } from "@/lib/mock-data";
import { Board, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BoardDashboardProps {
  board: Board;
  analysisState: "idle" | "loading" | "success";
  lastAnalysisLabel: string;
}

export function BoardDashboard({ board, analysisState, lastAnalysisLabel }: BoardDashboardProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const stats = getBoardStats(board);
  const selectedChannels = getSelectedChannels(board);

  return (
    <div className="space-y-6 pb-10">
      <section className="space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-slate-950">Workflow</h2>
          <p className="text-sm text-slate-500">
            AI monitoring {selectedChannels.length} channels · {stats.totalTasks} active signals · {lastAnalysisLabel}
          </p>
        </div>
        <div
          className={cn(
            "transition-all duration-300",
            analysisState === "loading" && "opacity-80 saturate-[0.96]",
            analysisState === "success" && "animate-in fade-in-0 duration-300"
          )}
        >
          <KanbanBoard board={board} onSelectTask={setSelectedTask} />
        </div>
      </section>

      <TaskDetailDrawer
        board={board}
        task={selectedTask}
        open={Boolean(selectedTask)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTask(null);
          }
        }}
      />
    </div>
  );
}
