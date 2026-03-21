import { ArrowRight } from "lucide-react";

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

function normalizeTaskMicrocopy(task: Task) {
  const current = task.latestUpdate.trim();

  if (current.startsWith("AI surfaced ")) {
    return `Synthesized from ${current.replace(/^AI surfaced\s+/i, "").replace(/\.$/, "")}.`;
  }

  if (current.startsWith("AI grouped ")) {
    return current.replace(/^AI grouped\s+/i, "Grouped ");
  }

  if (current.startsWith("Detected from ")) {
    return `Derived from ${current.replace(/^Detected from\s+/i, "").replace(/\.$/, "")}.`;
  }

  if (current.startsWith("The same UI regression ")) {
    return "Derived from repeated UI regression reports across frontend and demo-day channels.";
  }

  if (current.startsWith("Reasoning and UX requests ")) {
    return "Synthesized from repeated UX requests around the judging and overview flow.";
  }

  if (current.startsWith("Owner is consolidating ")) {
    return "Synthesized into a concise execution brief for the demo narrative.";
  }

  return current;
}

function ViewSourceAffordance({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition group-hover:text-neutral-900 ${className ?? ""}`}>
      View Source
      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </span>
  );
}

export function TaskCard({ board, task, onSelect }: TaskCardProps) {
  const priority = getMinimalPriorityStyle(task.priority);
  const microcopy = normalizeTaskMicrocopy(task);

  if (task.status === "detected") {
    return (
      <button type="button" onClick={() => onSelect(task)} className="group w-full text-left">
        <div className="rounded-lg border border-neutral-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <h3 className="text-base font-semibold text-neutral-950">{task.title}</h3>
          {microcopy ? (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-neutral-500">
              {microcopy}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
            <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
          </div>
          <div className="mt-4 flex items-center justify-end">
            <ViewSourceAffordance />
          </div>
        </div>
      </button>
    );
  }

  if (task.status === "waiting") {
    const messageCount = task.sourceMessages.length;
    const sourceSignal = `${messageCount} ${messageCount === 1 ? "source message" : "source messages"}`;

    return (
      <div className="group space-y-3 rounded-lg border border-neutral-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
        <button type="button" onClick={() => onSelect(task)} className="w-full space-y-3 text-left">
          <h3 className="text-base font-semibold text-neutral-900">{task.title}</h3>
          {microcopy ? (
            <p className="line-clamp-2 text-sm text-neutral-500">{microcopy}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
            <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
          </div>
          <p className="line-clamp-2 text-sm text-neutral-600">{task.aiReasoning}</p>
          <p className="text-xs text-neutral-500">Grounded in {sourceSignal}</p>
        </button>
        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={() => onSelect(task)}
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
          >
            View Source
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    );
  }

  const assignee = getTeamMember(board, task.assigneeId);
  const executionStatus = task.executionStatus ?? task.latestUpdate;

  return (
    <button type="button" onClick={() => onSelect(task)} className="group w-full text-left">
      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
        <h3 className="text-base font-semibold text-neutral-900">{task.title}</h3>
        {microcopy ? (
          <p className="line-clamp-2 text-sm text-neutral-500">{microcopy}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
          <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
        </div>
        <p className="line-clamp-2 text-sm text-neutral-700">{executionStatus}</p>
        <div className="flex items-center justify-between gap-3">
          {assignee ? (
            <p className="text-xs text-neutral-500">Assigned to {assignee.name}</p>
          ) : (
            <span />
          )}
          <ViewSourceAffordance />
        </div>
      </div>
    </button>
  );
}
