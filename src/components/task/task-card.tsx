import { getTeamMember } from "@/lib/mock-data";
import { Board, Priority, Task } from "@/lib/types";
import { taskTypeMeta } from "@/lib/utils";

interface TaskCardProps {
  board: Board;
  task: Task;
  onSelect: (task: Task) => void;
}

function MinimalBadge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium ${className ?? "border-neutral-200 bg-neutral-100 text-neutral-700"}`}
    >
      {children}
    </span>
  );
}

function getMinimalPriorityStyle(priority: Priority) {
  if (priority === "high" || priority === "critical") {
    return {
      label: "High",
      className: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  if (priority === "medium") {
    return {
      label: "Medium",
      className: "border-neutral-200 bg-neutral-100 text-neutral-700",
    };
  }

  return {
    label: "Low",
    className: "border-neutral-200 bg-neutral-100 text-neutral-500",
  };
}

export function TaskCard({ board, task, onSelect }: TaskCardProps) {
  const priority = getMinimalPriorityStyle(task.priority);

  if (task.status === "detected") {
    return (
      <button type="button" onClick={() => onSelect(task)} className="w-full text-left">
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <h3 className="text-base font-semibold text-neutral-950">{task.title}</h3>
          {task.latestUpdate ? (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-neutral-500">
              {task.latestUpdate}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
            <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
          </div>
        </div>
      </button>
    );
  }

  if (task.status === "waiting") {
    const messageCount = task.sourceMessages.length;
    const sourceSignal = `${messageCount} ${messageCount === 1 ? "message" : "messages"} detected`;

    return (
      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
        <button type="button" onClick={() => onSelect(task)} className="w-full space-y-3 text-left">
          <h3 className="text-base font-semibold text-neutral-900">{task.title}</h3>
          {task.latestUpdate ? (
            <p className="line-clamp-2 text-sm text-neutral-500">{task.latestUpdate}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
            <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
          </div>
          <p className="line-clamp-2 text-sm text-neutral-600">{task.aiReasoning}</p>
          <p className="text-xs text-neutral-500">{sourceSignal}</p>
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={(event) => event.stopPropagation()}
            className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={(event) => event.stopPropagation()}
            className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700"
          >
            Reject
          </button>
        </div>
      </div>
    );
  }

  const assignee = getTeamMember(board, task.assigneeId);
  const executionStatus = task.executionStatus ?? task.latestUpdate;

  return (
    <button type="button" onClick={() => onSelect(task)} className="w-full text-left">
      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
        <h3 className="text-base font-semibold text-neutral-900">{task.title}</h3>
        {task.latestUpdate ? (
          <p className="line-clamp-2 text-sm text-neutral-500">{task.latestUpdate}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
          <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
        </div>
        <p className="line-clamp-2 text-sm text-neutral-700">{executionStatus}</p>
        {assignee ? (
          <p className="text-xs text-neutral-500">Assigned to {assignee.name}</p>
        ) : null}
      </div>
    </button>
  );
}
