import { type ReactNode } from "react";
import { ArrowRight } from "lucide-react";

import { getTeamMember } from "@/lib/board-selectors";
import { Board, Priority, Task } from "@/lib/types";
import { taskTypeMeta } from "@/lib/utils";

interface TaskCardProps {
  board: Board;
  task: Task;
  onSelect: (task: Task) => void;
  onAccept: (task: Task) => void;
  onReject: (task: Task) => void;
  pendingActionTaskId?: string | null;
  pendingActionType?: "execute" | "dismiss" | null;
}

function MinimalBadge({
  children,
  className,
}: {
  children: ReactNode;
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
      className: "border-sky-200 bg-sky-50 text-sky-700",
    };
  }

  return {
    label: "Low",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };
}

function normalizeTaskMicrocopy(task: Task) {
  const current = task.latestUpdate.trim();

  if (!current) {
    return "";
  }

  if (current.startsWith("Prepared from ")) {
    return current;
  }

  if (current.startsWith("Accepted for execution ")) {
    return current;
  }

  if (current.startsWith("Rejected during review ")) {
    return current;
  }

  return current;
}

function ViewSourceAffordance({ className }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition group-hover:text-neutral-900 ${className ?? ""}`}
    >
      Open Drawer
      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </span>
  );
}

export function TaskCard({
  board,
  task,
  onSelect,
  onAccept,
  onReject,
  pendingActionTaskId,
  pendingActionType,
}: TaskCardProps) {
  const priority = getMinimalPriorityStyle(task.priority);
  const microcopy = normalizeTaskMicrocopy(task);
  const isPendingAction = pendingActionTaskId === task.id;

  if (task.status === "waiting_approval") {
    const messageCount = task.sourceMessages.length;
    const sourceSignal = `${messageCount} ${messageCount === 1 ? "source message" : "source messages"}`;

    return (
      <div className="group space-y-3 rounded-lg border border-neutral-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
        <button type="button" onClick={() => onSelect(task)} className="w-full space-y-3 text-left">
          <h3 className="inline rounded-md bg-amber-100/55 px-2 py-1 text-base font-semibold leading-8 text-neutral-900">
            {task.title}
          </h3>
          {microcopy ? <p className="line-clamp-2 text-sm text-neutral-500">{microcopy}</p> : null}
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
            onClick={(event) => {
              event.stopPropagation();
              onAccept(task);
            }}
            disabled={isPendingAction}
            className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:cursor-wait disabled:opacity-70"
          >
            {isPendingAction && pendingActionType === "execute" ? "Accepting..." : "Accept"}
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onReject(task);
            }}
            disabled={isPendingAction}
            className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 disabled:cursor-wait disabled:opacity-70"
          >
            {isPendingAction && pendingActionType === "dismiss" ? "Rejecting..." : "Reject"}
          </button>
          <button
            type="button"
            onClick={() => onSelect(task)}
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
          >
            Open Drawer
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    );
  }

  const assignee = getTeamMember(board, task.assigneeId);
  const artifactTitle = task.outputs[0]?.title;
  const statusLine = task.executionStatus ?? task.latestUpdate;

  if (task.status === "executed") {
    return (
      <button type="button" onClick={() => onSelect(task)} className="group w-full text-left">
        <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
          <h3 className="text-base font-semibold text-neutral-900">{task.title}</h3>
          {microcopy ? <p className="line-clamp-2 text-sm text-neutral-500">{microcopy}</p> : null}
          <div className="flex flex-wrap gap-2">
            <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
            <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
          </div>
          {artifactTitle ? <p className="line-clamp-1 text-sm font-medium text-indigo-700">{artifactTitle}</p> : null}
          <p className="line-clamp-2 text-sm text-neutral-700">{statusLine}</p>
          <div className="flex items-center justify-between gap-3">
            {assignee ? <p className="text-xs text-neutral-500">Assigned to {assignee.name}</p> : <span />}
            <ViewSourceAffordance />
          </div>
        </div>
      </button>
    );
  }

  return (
    <button type="button" onClick={() => onSelect(task)} className="group w-full text-left">
      <div className="space-y-3 rounded-lg border border-neutral-200 bg-white/95 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
        <h3 className="text-base font-semibold text-neutral-900">{task.title}</h3>
        {microcopy ? <p className="line-clamp-2 text-sm text-neutral-500">{microcopy}</p> : null}
        <div className="flex flex-wrap gap-2">
          <MinimalBadge>{taskTypeMeta[task.type].label}</MinimalBadge>
          <MinimalBadge className={priority.className}>{priority.label}</MinimalBadge>
        </div>
        <p className="line-clamp-2 text-sm text-neutral-600">Dismissed tasks stay available for traceability and later review.</p>
        <div className="flex items-center justify-end">
          <ViewSourceAffordance className="text-neutral-400 group-hover:text-neutral-700" />
        </div>
      </div>
    </button>
  );
}
