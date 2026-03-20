"use client";

import { useState } from "react";

import { KanbanBoard } from "@/components/kanban/kanban-board";
import { TaskDetailDrawer } from "@/components/task/task-detail-drawer";
import { Board, Task } from "@/lib/types";

interface BoardDashboardProps {
  board: Board;
}

export function BoardDashboard({ board }: BoardDashboardProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  return (
    <div className="space-y-6 pb-10">
      <section className="space-y-5">
        <h2 className="text-base font-semibold text-slate-950">Workflow</h2>
        <KanbanBoard board={board} onSelectTask={setSelectedTask} />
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
