import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Board, Task, TaskStatus } from "@/lib/types";
import { statusMeta } from "@/lib/utils";
import { TaskCard } from "@/components/task/task-card";

interface KanbanColumnProps {
  board: Board;
  status: TaskStatus;
  tasks: Task[];
  onSelectTask: (task: Task) => void;
}

export function KanbanColumn({ board, status, tasks, onSelectTask }: KanbanColumnProps) {
  const meta = statusMeta[status];

  return (
    <section className="flex w-[320px] shrink-0 flex-col rounded-[28px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur sm:w-[360px]">
      <div className="mb-4 flex items-center justify-between gap-3 px-2 pb-3">
        <div className="flex items-center gap-3">
          <span className={`size-2.5 rounded-full ${meta.accent}`} />
          <div>
            <h2 className="text-sm font-semibold text-slate-950">{meta.label}</h2>
            <p className="text-xs text-slate-500">AI workflow state</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-500">
          {tasks.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskCard key={task.id} task={task} board={board} onSelect={onSelectTask} />
          ))
        ) : (
          <EmptyState
            title="No tasks here"
            description={`AI-detected work will appear in ${meta.label.toLowerCase()} when matching discussion arrives.`}
            action={<ClipboardList className="size-4 text-slate-400" />}
          />
        )}
      </div>
    </section>
  );
}
