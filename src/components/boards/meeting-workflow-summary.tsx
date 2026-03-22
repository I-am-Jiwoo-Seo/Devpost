"use client";

import type { MeetingWorkflowRun } from "@/lib/workflows/run-state";

interface MeetingWorkflowSummaryProps {
  run: MeetingWorkflowRun;
}

export function MeetingWorkflowSummary({ run }: MeetingWorkflowSummaryProps) {
  return (
    <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5">
      <p className="text-sm font-semibold text-emerald-900">{run.summary.headline}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">
            Source
          </p>
          <p className="mt-2 text-sm text-emerald-950">{run.summary.sourceLabel}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">
            Permissions
          </p>
          <p className="mt-2 text-sm text-emerald-950">{run.summary.permissionSummary}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">
            Executed
          </p>
          <p className="mt-2 text-sm text-emerald-950">
            {run.summary.executedActionLabels.length
              ? run.summary.executedActionLabels.join(", ")
              : "No steps executed yet"}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">
            Outputs
          </p>
          <p className="mt-2 text-sm text-emerald-950">
            {run.summary.outputLabels.length
              ? run.summary.outputLabels.join(", ")
              : "No outputs created yet"}
          </p>
        </div>
      </div>
      {run.summary.blockerSummary ? (
        <p className="mt-4 text-sm leading-6 text-emerald-900">
          Outstanding issue: {run.summary.blockerSummary}
        </p>
      ) : null}
    </div>
  );
}
