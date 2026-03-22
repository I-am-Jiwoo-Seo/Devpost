"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useUser } from "@civic/auth/react";
import { Bot, CalendarDays, CircleCheckBig, Sparkles, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { SourceMessageList } from "@/components/task/source-message-list";
import { StageAccordionSection } from "@/components/task/stage-accordion-section";
import { Timeline } from "@/components/task/timeline";
import { DrawerLifecycleStage, WorkflowStepper } from "@/components/task/workflow-stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getTeamMember } from "@/lib/board-selectors";
import { Artifact, Board, Task } from "@/lib/types";
import {
  cn,
  formatConfidence,
  formatDate,
  priorityMeta,
  statusMeta,
  taskTypeMeta,
} from "@/lib/utils";

interface TaskDetailDrawerProps {
  board: Board;
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExecuteTask: (task: Task) => void;
  onDismissTask: (task: Task) => void;
  pendingActionTaskId?: string | null;
  pendingActionType?: "execute" | "dismiss" | null;
  actionError?: string | null;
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
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
          {eyebrow}
        </p>
      ) : null}
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-slate-950">{title}</h3>
        <p className="max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function formatDueDateLabel(dueDate?: string) {
  if (!dueDate) {
    return "No deadline captured";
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
  if (stage === "executed") {
    return {
      waiting_approval: false,
      executed: true,
      dismissed: false,
    };
  }

  if (stage === "dismissed") {
    return {
      waiting_approval: false,
      executed: false,
      dismissed: true,
    };
  }

  return {
    waiting_approval: true,
    executed: false,
    dismissed: false,
  };
}

function ReviewStageContent({ board, task }: { board: Board; task: Task }) {
  const assignee = getTeamMember(board, task.assigneeId);
  const confidenceValue = Math.round(task.confidence * 100);
  const [sourceOpen, setSourceOpen] = useState(false);

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Review Brief"
          title="Grounded task summary"
          description="What this task is, who it points to, and what evidence put it into the waiting for approval queue."
        />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Assignee
            </p>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-slate-950 text-xs font-semibold text-white">
                {assignee?.avatarFallback ?? "AI"}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-slate-900">{assignee?.name ?? "Unassigned"}</p>
                <p className="text-xs leading-5 text-slate-500">
                  {assignee?.role ?? "No owner assigned yet"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Confidence
              </p>
              <span className="text-sm font-semibold text-slate-900">
                {formatConfidence(task.confidence)}
              </span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-slate-900 transition-[width] duration-300"
                style={{ width: `${confidenceValue}%` }}
              />
            </div>
            <p className="mt-3 text-xs leading-6 text-slate-500">
              Review this recommendation before execution begins.
            </p>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 md:col-span-2 xl:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Owner / due date
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarDays className="size-4 text-slate-400" />
              <span>{formatDueDateLabel(task.dueDate)}</span>
            </div>
            <p className="mt-3 text-xs leading-6 text-slate-500">
              {task.ownerName
                ? `Owner signal: ${task.ownerName}.`
                : task.ownerType === "current_user"
                  ? "Owner signal: current user."
                  : "Owner signal: no explicit owner captured yet."}
            </p>
            <p className="mt-2 text-xs leading-6 text-slate-500">
              {task.relevanceReason ||
                "If you accept this task, AlterMind will generate the first execution plan immediately."}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="AI Reasoning"
          title="Why AlterMind recommends this work"
          description="The grounded rationale and product impact used to decide that this item should enter human review."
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
        subtitle="Traceability back to the conversation evidence that informed this review-ready task."
        meta={`${task.sourceMessages.length} ${task.sourceMessages.length === 1 ? "message" : "messages"}`}
        open={sourceOpen}
        onToggle={() => setSourceOpen((current) => !current)}
      >
        <SourceMessageList board={board} messages={task.sourceMessages} />
      </StageAccordionSection>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Timeline"
          title="Review history"
          description="Persisted lifecycle events for how this task was proposed, reviewed, and handled."
        />
        <div className="mt-4">
          <Timeline events={task.timeline} />
        </div>
      </section>
    </div>
  );
}

function ExecutedStageContent({ task }: { task: Task }) {
  const executionSummary = task.executionStatus ?? task.latestUpdate;

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-indigo-200/80 bg-indigo-50/45 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Execution Summary"
          title="Current outcome"
          description="Execution support and outputs for the latest completed action on this task."
        />
        <div className="mt-4 rounded-3xl border border-indigo-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-sm leading-7 text-slate-700">{executionSummary}</p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <SectionIntro
          eyebrow="Outputs / Artifacts"
          title="Execution plan"
          description="Persisted execution material generated when the task was accepted."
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
              No persisted execution artifact was found for this task yet.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DismissedStageContent({ task }: { task: Task }) {
  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <SectionIntro
        eyebrow="Dismissal"
        title="Dismissed from active execution"
        description="This task remains stored with its evidence and history, but it is no longer in the active queue."
      />
      <div className="mt-4 rounded-3xl border border-slate-200 bg-slate-50/80 p-5 text-sm leading-7 text-slate-600">
        {task.latestUpdate}
      </div>
    </section>
  );
}

function ReviewActionFooter({
  task,
  onExecuteTask,
  onDismissTask,
  pendingActionTaskId,
  pendingActionType,
  actionError,
}: {
  task: Task;
  onExecuteTask: (task: Task) => void;
  onDismissTask: (task: Task) => void;
  pendingActionTaskId?: string | null;
  pendingActionType?: "execute" | "dismiss" | null;
  actionError?: string | null;
}) {
  const { user, signIn } = useUser();
  const isPendingAction = pendingActionTaskId === task.id;
  const isAuthenticated = Boolean(user);

  return (
    <div className="sticky bottom-0 z-10 border-t border-slate-200/80 bg-slate-50/95 px-6 py-4 backdrop-blur sm:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">Ready to decide</p>
          <p className="text-sm text-slate-500">
            Accept to execute this task and generate a Gemini-backed checklist. Reject to dismiss it without deleting the evidence trail.
          </p>
          {!isAuthenticated ? (
            <p className="text-sm text-slate-600">
              Sign in with Civic before you accept or reject this task.
            </p>
          ) : null}
          {actionError ? <p className="text-sm text-rose-600">{actionError}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {!isAuthenticated ? (
            <Button
              variant="outline"
              onClick={() => signIn()}
              className="rounded-xl border-slate-200 bg-white px-4"
            >
              Sign in with Civic
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() => onDismissTask(task)}
            disabled={isPendingAction || !isAuthenticated}
            className="rounded-xl border-slate-200 bg-white px-4 disabled:cursor-wait disabled:opacity-70"
          >
            {isPendingAction && pendingActionType === "dismiss" ? "Rejecting..." : "Reject"}
          </Button>
          <Button
            onClick={() => onExecuteTask(task)}
            disabled={isPendingAction || !isAuthenticated}
            className="rounded-xl border border-slate-950 bg-slate-950 px-4 text-white hover:bg-slate-900 disabled:cursor-wait disabled:opacity-70"
          >
            {isPendingAction && pendingActionType === "execute" ? "Accepting..." : "Accept"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function TaskDrawerBody({
  board,
  task,
  onExecuteTask,
  onDismissTask,
  pendingActionTaskId,
  pendingActionType,
  actionError,
}: {
  board: Board;
  task: Task;
  onExecuteTask: (task: Task) => void;
  onDismissTask: (task: Task) => void;
  pendingActionTaskId?: string | null;
  pendingActionType?: "execute" | "dismiss" | null;
  actionError?: string | null;
}) {
  const lifecycleStage = task.status;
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

      <StageAccordionSection
        title="Waiting for approval"
        subtitle="Evidence, reasoning, and review context for this task before the final decision is made."
        meta={`${formatConfidence(task.confidence)} · ${task.sourceMessages.length} ${task.sourceMessages.length === 1 ? "message" : "messages"}`}
        open={expandedStages.waiting_approval}
        onToggle={() => toggleStage("waiting_approval")}
      >
        <ReviewStageContent board={board} task={task} />
      </StageAccordionSection>

      {lifecycleStage === "executed" ? (
        <StageAccordionSection
          title="Executed"
          subtitle="Persisted execution output generated when this task was accepted."
          meta={`${task.outputs.length} ${task.outputs.length === 1 ? "artifact" : "artifacts"}`}
          open={expandedStages.executed}
          onToggle={() => toggleStage("executed")}
        >
          <ExecutedStageContent task={task} />
        </StageAccordionSection>
      ) : null}

      {lifecycleStage === "dismissed" ? (
        <StageAccordionSection
          title="Dismissed"
          subtitle="Why the task left the active queue while keeping its evidence and history intact."
          meta={`${task.timeline.length} ${task.timeline.length === 1 ? "event" : "events"}`}
          open={expandedStages.dismissed}
          onToggle={() => toggleStage("dismissed")}
        >
          <DismissedStageContent task={task} />
        </StageAccordionSection>
      ) : null}

      {lifecycleStage === "waiting_approval" ? (
        <ReviewActionFooter
          task={task}
          onExecuteTask={onExecuteTask}
          onDismissTask={onDismissTask}
          pendingActionTaskId={pendingActionTaskId}
          pendingActionType={pendingActionType}
          actionError={actionError}
        />
      ) : null}
    </div>
  );
}

export function TaskDetailDrawer({
  board,
  task,
  open,
  onOpenChange,
  onExecuteTask,
  onDismissTask,
  pendingActionTaskId,
  pendingActionType,
  actionError,
}: TaskDetailDrawerProps) {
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
                        {task?.latestUpdate ?? "Review the task evidence, accept to execute, or reject to dismiss it."}
                      </Dialog.Description>
                    </div>
                  </div>
                  <Dialog.Close className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-slate-300 hover:text-slate-900">
                    <X className="size-4" />
                  </Dialog.Close>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-7 sm:px-8 sm:py-8">
                {task ? (
                  <TaskDrawerBody
                    key={`${task.id}:${task.status}`}
                    board={board}
                    task={task}
                    onExecuteTask={onExecuteTask}
                    onDismissTask={onDismissTask}
                    pendingActionTaskId={pendingActionTaskId}
                    pendingActionType={pendingActionType}
                    actionError={actionError}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
