"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MinusCircle,
  PauseCircle,
  XCircle,
} from "lucide-react";

import type { MeetingWorkflowTimelineStage } from "@/lib/workflows/status";

interface MeetingWorkflowTimelineProps {
  stages: MeetingWorkflowTimelineStage[];
}

function getStageStatusMeta(status: MeetingWorkflowTimelineStage["status"]) {
  switch (status) {
    case "success":
      return {
        icon: CheckCircle2,
        dotClassName: "border-emerald-200 bg-emerald-50 text-emerald-600",
        badgeClassName:
          "border border-emerald-200 bg-emerald-50 text-emerald-700",
        label: "Success",
      };
    case "partial_success":
      return {
        icon: AlertTriangle,
        dotClassName: "border-amber-200 bg-amber-50 text-amber-600",
        badgeClassName: "border border-amber-200 bg-amber-50 text-amber-700",
        label: "Partial",
      };
    case "failed":
      return {
        icon: XCircle,
        dotClassName: "border-rose-200 bg-rose-50 text-rose-600",
        badgeClassName: "border border-rose-200 bg-rose-50 text-rose-700",
        label: "Failed",
      };
    case "blocked":
      return {
        icon: PauseCircle,
        dotClassName: "border-amber-200 bg-amber-50 text-amber-600",
        badgeClassName: "border border-amber-200 bg-amber-50 text-amber-700",
        label: "Blocked",
      };
    case "in_progress":
      return {
        icon: LoaderCircle,
        dotClassName: "border-sky-200 bg-sky-50 text-sky-600",
        badgeClassName: "border border-sky-200 bg-sky-50 text-sky-700",
        label: "Running",
      };
    case "skipped":
      return {
        icon: MinusCircle,
        dotClassName: "border-slate-200 bg-slate-100 text-slate-500",
        badgeClassName: "border border-slate-200 bg-slate-100 text-slate-700",
        label: "Skipped",
      };
    default:
      return {
        icon: Clock3,
        dotClassName: "border-slate-200 bg-white text-slate-500",
        badgeClassName: "border border-slate-200 bg-white text-slate-700",
        label: "Pending",
      };
  }
}

export function MeetingWorkflowTimeline({
  stages,
}: MeetingWorkflowTimelineProps) {
  if (!stages.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
        No workflow stages are available yet.
      </div>
    );
  }

  return (
    <div className="relative space-y-4 pl-1">
      <div className="absolute bottom-0 left-[18px] top-2 w-px bg-slate-200" />
      {stages.map((stage) => {
        const meta = getStageStatusMeta(stage.status);
        const Icon = meta.icon;

        return (
          <div key={stage.id} className="relative pl-12">
            <div className="absolute left-0 top-1 flex items-center justify-center">
              <div
                className={`flex size-9 items-center justify-center rounded-full border shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${meta.dotClassName}`}
              >
                <Icon
                  className={`size-4 ${stage.status === "in_progress" ? "animate-spin" : ""}`}
                />
              </div>
            </div>

            <article className="rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-slate-950">{stage.label}</p>
                  <p className="text-sm leading-6 text-slate-600">{stage.description}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ${meta.badgeClassName}`}
                >
                  {meta.label}
                </span>
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
}
