import { TaskCard } from "@/components/task/task-card";
import { Board, Task, TaskStatus } from "@/lib/types";
import { cn, statusMeta } from "@/lib/utils";

interface KanbanColumnProps {
  board: Board;
  status: TaskStatus;
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onAcceptTask: (task: Task) => void;
  onRejectTask: (task: Task) => void;
  pendingActionTaskId?: string | null;
  pendingActionType?: "execute" | "dismiss" | null;
}

export function KanbanColumn({
  board,
  status,
  tasks,
  onSelectTask,
  onAcceptTask,
  onRejectTask,
  pendingActionTaskId,
  pendingActionType,
}: KanbanColumnProps) {
  const meta = statusMeta[status];
  const isReviewStage = status === "waiting_approval";
  const isExecutionStage = status === "executed";

  return (
    <section
      className={cn(
        "flex min-w-[320px] flex-col rounded-xl border p-3 transition-shadow",
        isReviewStage
          ? "border-amber-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_22px_48px_rgba(245,158,11,0.10)]"
          : isExecutionStage
            ? "border-indigo-200/70 bg-indigo-50/30 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            : "border-slate-200/80 bg-slate-50/70 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-neutral-200 px-1 pb-3">
        <div className="flex items-center gap-2.5">
          <span className={`size-2 rounded-full ${meta.accent}`} />
          <h2 className="text-sm font-semibold text-neutral-950">{meta.label}</h2>
        </div>
        <span className="inline-flex min-w-8 items-center justify-center rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-600">
          {tasks.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              board={board}
              onSelect={onSelectTask}
              onAccept={onAcceptTask}
              onReject={onRejectTask}
              pendingActionTaskId={pendingActionTaskId}
              pendingActionType={pendingActionType}
            />
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-neutral-200 bg-white px-4 py-8 text-sm text-neutral-500">
            No tasks in {meta.label.toLowerCase()}.
          </div>
        )}
      </div>
    </section>
  );
}
