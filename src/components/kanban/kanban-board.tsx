import { KanbanColumn } from "@/components/kanban/kanban-column";
import { getTasksByStatus, taskStatusOrder } from "@/lib/mock-data";
import { Board, Task } from "@/lib/types";

interface KanbanBoardProps {
  board: Board;
  onSelectTask: (task: Task) => void;
}

export function KanbanBoard({ board, onSelectTask }: KanbanBoardProps) {
  const groupedTasks = getTasksByStatus(board);

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex min-w-max gap-4">
        {taskStatusOrder.map((status) => (
          <KanbanColumn
            key={status}
            board={board}
            status={status}
            tasks={groupedTasks[status]}
            onSelectTask={onSelectTask}
          />
        ))}
      </div>
    </div>
  );
}
