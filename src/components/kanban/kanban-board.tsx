import { KanbanColumn } from "@/components/kanban/kanban-column";
import { getTasksByStatus, taskStatusOrder } from "@/lib/board-selectors";
import { Board, Task } from "@/lib/types";

interface KanbanBoardProps {
  board: Board;
  onSelectTask: (task: Task) => void;
  onAcceptTask: (task: Task) => void;
  onRejectTask: (task: Task) => void;
  pendingActionTaskId?: string | null;
  pendingActionType?: "execute" | "dismiss" | null;
}

export function KanbanBoard({
  board,
  onSelectTask,
  onAcceptTask,
  onRejectTask,
  pendingActionTaskId,
  pendingActionType,
}: KanbanBoardProps) {
  const groupedTasks = getTasksByStatus(board);

  return (
    <div className="overflow-x-auto pb-4">
      <div className="grid min-w-[1020px] grid-cols-3 items-start gap-5">
        {taskStatusOrder.map((status) => (
          <KanbanColumn
            key={status}
            board={board}
            status={status}
            tasks={groupedTasks[status]}
            onSelectTask={onSelectTask}
            onAcceptTask={onAcceptTask}
            onRejectTask={onRejectTask}
            pendingActionTaskId={pendingActionTaskId}
            pendingActionType={pendingActionType}
          />
        ))}
      </div>
    </div>
  );
}
