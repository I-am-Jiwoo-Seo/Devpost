import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { Priority, TaskStatus, TaskType } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const statusMeta: Record<
  TaskStatus,
  { label: string; tone: string; accent: string }
> = {
  detected: {
    label: "Detected",
    tone: "border-slate-200 bg-white/90 text-slate-700",
    accent: "bg-slate-500",
  },
  waiting_for_approval: {
    label: "Waiting for Approval",
    tone: "border-amber-200 bg-amber-50 text-amber-900",
    accent: "bg-amber-500",
  },
  ready: {
    label: "Ready",
    tone: "border-sky-200 bg-sky-50 text-sky-900",
    accent: "bg-sky-500",
  },
  in_execution: {
    label: "In Execution",
    tone: "border-indigo-200 bg-indigo-50 text-indigo-900",
    accent: "bg-indigo-500",
  },
  completed: {
    label: "Completed",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-900",
    accent: "bg-emerald-500",
  },
};

export const taskTypeMeta: Record<
  TaskType,
  { label: string; tone: string; subtleTone: string }
> = {
  bug: {
    label: "Bug",
    tone: "border-rose-200 bg-rose-50 text-rose-700",
    subtleTone: "text-rose-600",
  },
  task: {
    label: "Task",
    tone: "border-slate-200 bg-slate-50 text-slate-700",
    subtleTone: "text-slate-600",
  },
  deadline: {
    label: "Deadline",
    tone: "border-orange-200 bg-orange-50 text-orange-700",
    subtleTone: "text-orange-600",
  },
  decision: {
    label: "Decision",
    tone: "border-violet-200 bg-violet-50 text-violet-700",
    subtleTone: "text-violet-600",
  },
  idea: {
    label: "Idea",
    tone: "border-cyan-200 bg-cyan-50 text-cyan-700",
    subtleTone: "text-cyan-600",
  },
};

export const priorityMeta: Record<
  Priority,
  { label: string; tone: string; sortWeight: number }
> = {
  low: {
    label: "Low",
    tone: "border-slate-200 bg-slate-50 text-slate-600",
    sortWeight: 1,
  },
  medium: {
    label: "Medium",
    tone: "border-blue-200 bg-blue-50 text-blue-700",
    sortWeight: 2,
  },
  high: {
    label: "High",
    tone: "border-amber-200 bg-amber-50 text-amber-800",
    sortWeight: 3,
  },
  critical: {
    label: "Critical",
    tone: "border-rose-200 bg-rose-50 text-rose-700",
    sortWeight: 4,
  },
};

export function formatRelativeTime(input: string) {
  const value = new Date(input).getTime();
  const delta = value - Date.now();
  const absDelta = Math.abs(delta);
  const minutes = Math.round(absDelta / (1000 * 60));

  if (minutes < 60) {
    return `${minutes || 1}m ${delta < 0 ? "ago" : "from now"}`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ${delta < 0 ? "ago" : "from now"}`;
  }

  const days = Math.round(hours / 24);
  return `${days}d ${delta < 0 ? "ago" : "from now"}`;
}

export function formatDate(input?: string) {
  if (!input) {
    return "No due date";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(input));
}

export function formatTimestamp(input: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(input));
}

export function formatConfidence(confidence: number) {
  return `${Math.round(confidence * 100)}% confidence`;
}

export function getInitials(value: string) {
  return value
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
