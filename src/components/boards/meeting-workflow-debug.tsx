"use client";

import type { MeetingPlanResponse, MeetingToolExecutionResponse } from "@/lib/agents/schemas/meeting-plan";
import type { MeetingWorkflowExecutionResponse } from "@/lib/workflows/meeting-execution";
import type { MeetingWorkflowRun } from "@/lib/workflows/run-state";

interface MeetingWorkflowDebugProps {
  run: MeetingWorkflowRun;
  planResult: MeetingPlanResponse;
  toolResult: MeetingToolExecutionResponse | null;
  workflowResult: MeetingWorkflowExecutionResponse | null;
}

export function MeetingWorkflowDebug({
  run,
  planResult,
  toolResult,
  workflowResult,
}: MeetingWorkflowDebugProps) {
  return (
    <details className="rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
      <summary className="cursor-pointer text-sm font-medium text-slate-900">
        Dev debug surface
      </summary>
      <div className="mt-4 space-y-3 text-sm text-slate-600">
        <p><span className="font-medium text-slate-900">Run id:</span> {run.runId}</p>
        <p><span className="font-medium text-slate-900">Workflow state:</span> {run.workflowState}</p>
        <p><span className="font-medium text-slate-900">Started:</span> {run.startedAt}</p>
        <p><span className="font-medium text-slate-900">Updated:</span> {run.updatedAt}</p>
        <p><span className="font-medium text-slate-900">Scenario:</span> {run.scenarioId ?? "none"}</p>
        <pre className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-700">
{JSON.stringify(
  {
    planRunId: planResult.runId,
    planDurationMs: planResult.durationMs,
    planDemo: planResult.demo,
    toolResult,
    workflowResult,
  },
  null,
  2
)}
        </pre>
      </div>
    </details>
  );
}
