"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Bot, CalendarDays, CircleCheckBig, Sparkles, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { NextMovesPanel } from "@/components/task/next-moves-panel";
import { SourceMessageList } from "@/components/task/source-message-list";
import { StageAccordionSection } from "@/components/task/stage-accordion-section";
import { Timeline } from "@/components/task/timeline";
import { DrawerLifecycleStage, WorkflowStepper } from "@/components/task/workflow-stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getTeamMember } from "@/lib/mock-data";
import { Artifact, Board, Task } from "@/lib/types";
import { cn, formatConfidence, formatDate, priorityMeta, statusMeta, taskTypeMeta } from "@/lib/utils";

interface TaskDetailDrawerProps {
  board: Board;
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SectionIntroProps {
  eyebrow?: string;
  title: string;
  description: string;
}

type StageAccordionKey = DrawerLifecycleStage;
type StageAccordionState = Record<StageAccordionKey, boolean>;

function SectionIntro({ eyebrow, title, description }: SectionIntroProps) {
  return (
    <div className="space-y-2">
      {eyebrow ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">{eyebrow}</p>
      ) : null}
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-slate-950">{title}</h3>
        <p className="max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function mapTaskStatusToLifecycle(status: Task["status"]): DrawerLifecycleStage {
  if (status === "waiting") {
    return "approval";
  }

  if (status === "in_execution") {
    return "executed";
  }

  return "detected";
}

function formatDueDateLabel(dueDate?: string) {
  if (!dueDate) {
    return "No deadline detected";
  }

  return formatDate(dueDate);
}

function renderArtifactContent(output: Artifact): ReactNode {
  const lines = output.content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const isNumberedList = lines.length > 1 && lines.every((line) => /^\d+\./.test(line));

  if (isNumberedList) {
    return (
      <ol className="space-y-2 pl-5 text-sm leading-7 text-slate-600 marker:font-semibold marker:text-slate-500">
        {lines.map((line) => (
          <li key={line}>{line.replace(/^\d+\.\s*/, "")}</li>
        ))}
      </ol>
    );
  }

  return <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{output.content}</p>;
}

function getDefaultExpandedStages(stage: DrawerLifecycleStage): StageAccordionState {
  if (stage === "approval") {
    return {
      detected: false,
      approval: true,
      executed: false,
    };
  }

  if (stage === "executed") {
    return {
      detected: false,
      approval: false,
      executed: true,
    };
  }

  return {
    detected: true,
    approval: false,
    executed: false,
  };
}

function DetectedStageContent({ board, task }: { board: Board; task: Task }) {
  const assignee = getTeamMember(board, task.assigneeId);
  const confidenceValue = Math.round(task.confidence * 100);
  const [sourceOpen, setSourceOpen] = useState(false);

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Overview"
          title="Live task intelligence"
          description="The current owner signal, confidence level, and timing cues that shape how this item should move next."
        />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Assignee</p>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-slate-950 text-xs font-semibold text-white">
                {assignee?.avatarFallback ?? "AI"}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-slate-900">{assignee?.name ?? "Unassigned"}</p>
                <p className="text-xs leading-5 text-slate-500">{assignee?.role ?? "No owner assigned yet"}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Confidence</p>
              <span className="text-sm font-semibold text-slate-900">{formatConfidence(task.confidence)}</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-slate-900 transition-[width] duration-300"
                style={{ width: `${confidenceValue}%` }}
              />
            </div>
            <p className="mt-3 text-xs leading-6 text-slate-500">
              Why this task matters is grounded in real Discord signals.
            </p>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 md:col-span-2 xl:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Due date</p>
            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarDays className="size-4 text-slate-400" />
              <span>{formatDueDateLabel(task.dueDate)}</span>
            </div>
            <p className="mt-3 text-xs leading-6 text-slate-500">
              Human approval checkpoints stay visible before execution proceeds.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="AI Reasoning"
          title="Why Altermind surfaced this work item"
          description="Why this item appeared now, and what makes it important enough to warrant attention before the board moves on."
        />
        <div className="mt-4 space-y-3">
          <div className="rounded-3xl border border-violet-200 bg-violet-50/70 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-800">
              <Bot className="size-4" />
              AI reasoning
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-700">{task.aiReasoning}</p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <CircleCheckBig className="size-4 text-emerald-500" />
              Why it matters
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-600">{task.whyItMatters}</p>
          </div>
        </div>
      </section>

      <StageAccordionSection
        title="Source Messages"
        subtitle="Traceability back to the conversations that informed the detection, wording, and urgency of this work item."
        meta={`${task.sourceMessages.length} ${task.sourceMessages.length === 1 ? "message" : "messages"}`}
        open={sourceOpen}
        onToggle={() => setSourceOpen((current) => !current)}
      >
        <SourceMessageList board={board} messages={task.sourceMessages} />
      </StageAccordionSection>
    </div>
  );
}

function ApprovalStageContent({ task, showActions }: { task: Task; showActions: boolean }) {
  return (
    <div className="space-y-4">
      {showActions ? (
        <section className="rounded-3xl border border-amber-200/80 bg-amber-50/70 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <SectionIntro
            eyebrow="Decision"
            title="Approval required"
            description="This item is waiting for a human decision before it can move into execution."
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className="rounded-xl border border-slate-950 bg-slate-950 px-4 text-white hover:bg-slate-900">
              Approve
            </Button>
            <Button variant="outline" className="rounded-xl border-slate-200 bg-white px-4">
              Reject
            </Button>
          </div>
        </section>
      ) : null}

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Progress Timeline"
          title="Approval history"
          description="Detection, approvals, owner changes, and execution signals in one readable timeline."
        />
        <div className="mt-4">
          <Timeline events={task.timeline} />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Next Moves"
          title="Suggested actions"
          description="Suggested follow-up options that can help move the task from evidence to action."
        />
        <div className="mt-4">
          <NextMovesPanel actions={task.nextMoves} />
        </div>
      </section>
    </div>
  );
}

function ExecutionStageContent({ task }: { task: Task }) {
  const executionSummary = task.executionStatus ?? task.latestUpdate;

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-indigo-200/80 bg-indigo-50/45 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Execution summary"
          title="Current outcome"
          description="Execution support and outputs for the latest stage of the task."
        />
        <div className="mt-4 rounded-3xl border border-indigo-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-sm leading-7 text-slate-700">{executionSummary}</p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Outputs / Artifacts"
          title="Execution results"
          description="Generated previews and support material from the current execution state."
        />
        <div className="mt-4 grid gap-3">
          {task.outputs.length ? (
            task.outputs.map((output) => (
              <article
                key={output.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Sparkles className="size-4 text-slate-400" />
                  {output.title}
                </div>
                <div className="mt-4">{renderArtifactContent(output)}</div>
              </article>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-500">
              Execution outputs will appear here once support material has been generated.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function TaskDrawerBody({ board, task }: { board: Board; task: Task }) {
  const lifecycleStage = mapTaskStatusToLifecycle(task.status);
  const [expandedStages, setExpandedStages] = useState<StageAccordionState>(() =>
    getDefaultExpandedStages(lifecycleStage)
  );

  const toggleStage = (stage: StageAccordionKey) => {
    setExpandedStages((current) => ({
      ...current,
      [stage]: !current[stage],
    }));
  };

  return (
    <div className="space-y-6">
      <WorkflowStepper stage={lifecycleStage} />

      {lifecycleStage === "detected" ? (
        <StageAccordionSection
          title="Detected stage"
          subtitle="Overview, reasoning, and source grounding for the detected work item."
          meta={`${formatConfidence(task.confidence)} · ${task.sourceMessages.length} ${task.sourceMessages.length === 1 ? "message" : "messages"}`}
          open={expandedStages.detected}
          onToggle={() => toggleStage("detected")}
        >
          <DetectedStageContent board={board} task={task} />
        </StageAccordionSection>
      ) : null}

      {lifecycleStage === "approval" || lifecycleStage === "executed" ? (
        <StageAccordionSection
          title="Detected stage"
          subtitle="Overview, AI reasoning, and source traceability from the original detection."
          meta={`${formatConfidence(task.confidence)} · ${task.sourceMessages.length} ${task.sourceMessages.length === 1 ? "message" : "messages"}`}
          open={expandedStages.detected}
          onToggle={() => toggleStage("detected")}
        >
          <DetectedStageContent board={board} task={task} />
        </StageAccordionSection>
      ) : null}

      {lifecycleStage === "approval" ? (
        <StageAccordionSection
          title="Approval stage"
          subtitle="Decision context, approval history, and the next actions available now."
          meta={`${task.timeline.length} ${task.timeline.length === 1 ? "event" : "events"} · ${task.nextMoves.length} ${task.nextMoves.length === 1 ? "action" : "actions"}`}
          open={expandedStages.approval}
          onToggle={() => toggleStage("approval")}
        >
          <ApprovalStageContent task={task} showActions />
        </StageAccordionSection>
      ) : null}

      {lifecycleStage === "executed" ? (
        <>
          <StageAccordionSection
            title="Approval stage"
            subtitle="Approval history and suggested follow-up actions preserved as workflow traceability."
            meta={`${task.timeline.length} ${task.timeline.length === 1 ? "event" : "events"} · ${task.nextMoves.length} ${task.nextMoves.length === 1 ? "action" : "actions"}`}
            open={expandedStages.approval}
            onToggle={() => toggleStage("approval")}
          >
            <ApprovalStageContent task={task} showActions={false} />
          </StageAccordionSection>

          <StageAccordionSection
            title="Execution stage"
            subtitle="Outputs, result summary, and execution outcome for the current task state."
            meta={`${task.outputs.length} ${task.outputs.length === 1 ? "preview" : "previews"}`}
            open={expandedStages.executed}
            onToggle={() => toggleStage("executed")}
          >
            <ExecutionStageContent task={task} />
          </StageAccordionSection>
        </>
      ) : null}
    </div>
  );
}

export function TaskDetailDrawer({ board, task, open, onOpenChange }: TaskDetailDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full justify-end data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=open]:duration-300 sm:pl-10">
          <div className="h-full w-full max-w-[860px] border-l border-slate-200/80 bg-slate-50 shadow-[0_18px_60px_rgba(15,23,42,0.18)]">
            <div className="flex h-full flex-col">
              <div className="sticky top-0 z-10 border-b border-slate-200/80 bg-slate-50/95 backdrop-blur">
                <div className="flex items-start justify-between gap-4 px-6 py-6 sm:px-8">
                  <div className="min-w-0 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {task ? (
                        <>
                          <Badge className={cn("rounded-full px-3 py-1 text-[11px] font-medium", taskTypeMeta[task.type].tone)}>
                            {taskTypeMeta[task.type].label}
                          </Badge>
                          <Badge className={cn("rounded-full px-3 py-1 text-[11px] font-medium", priorityMeta[task.priority].tone)}>
                            {priorityMeta[task.priority].label}
                          </Badge>
                          <Badge className={cn("rounded-full px-3 py-1 text-[11px] font-medium", statusMeta[task.status].tone)}>
                            {statusMeta[task.status].label}
                          </Badge>
                        </>
                      ) : null}
                    </div>
                    <div className="space-y-3">
                      <Dialog.Title className="max-w-3xl text-2xl font-semibold tracking-tight text-slate-950 sm:text-[2rem] sm:leading-tight">
                        {task?.title ?? "Task details"}
                      </Dialog.Title>
                      <Dialog.Description className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                        {task?.latestUpdate ?? "Review AI reasoning, source evidence, and suggested next moves."}
                      </Dialog.Description>
                    </div>
                  </div>
                  <Dialog.Close className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-slate-300 hover:text-slate-900">
                    <X className="size-4" />
                  </Dialog.Close>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-7 sm:px-8 sm:py-8">
                {task ? <TaskDrawerBody key={`${task.id}-${open ? "open" : "closed"}`} board={board} task={task} /> : null}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
