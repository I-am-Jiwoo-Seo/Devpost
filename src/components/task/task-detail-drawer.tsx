"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Bot, CalendarDays, ChevronDown, CircleCheckBig, Sparkles, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { NextMovesPanel } from "@/components/task/next-moves-panel";
import { SourceMessageList } from "@/components/task/source-message-list";
import { Timeline } from "@/components/task/timeline";
import { Badge } from "@/components/ui/badge";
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

interface DisclosureSectionProps {
  title: string;
  description: string;
  meta: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

type SectionKey = "reasoning" | "sources" | "timeline" | "nextMoves" | "outputs";
type SectionState = Record<SectionKey, boolean>;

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

function DisclosureSection({ title, description, meta, open, onToggle, children }: DisclosureSectionProps) {
  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-4 rounded-3xl px-5 py-4 text-left transition hover:bg-slate-50/70"
        aria-expanded={open}
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight text-slate-950">{title}</h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              {meta}
            </span>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
        </div>

        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition">
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
        </span>
      </button>

      {open ? (
        <div className="animate-in fade-in-0 slide-in-from-top-1 px-5 pb-5 duration-200">
          <div className="border-t border-slate-200/80 pt-4">{children}</div>
        </div>
      ) : null}
    </section>
  );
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

function getInitialSections(status: Task["status"]): SectionState {
  switch (status) {
    case "detected":
      return {
        reasoning: true,
        sources: true,
        timeline: false,
        nextMoves: true,
        outputs: false,
      };
    case "waiting":
      return {
        reasoning: true,
        sources: true,
        timeline: false,
        nextMoves: true,
        outputs: false,
      };
    case "in_execution":
      return {
        reasoning: false,
        sources: false,
        timeline: true,
        nextMoves: true,
        outputs: true,
      };
  }
}

function TaskDrawerBody({ board, task }: { board: Board; task: Task }) {
  const assignee = getTeamMember(board, task.assigneeId);
  const confidenceValue = Math.round(task.confidence * 100);
  const [sections, setSections] = useState<SectionState>(() => getInitialSections(task.status));

  const toggleSection = (key: SectionKey) => {
    setSections((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  return (
    <div className="space-y-6">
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

      <DisclosureSection
        title="AI Reasoning"
        description="Why Altermind surfaced this work item and why it matters right now."
        meta="Reasoning + impact"
        open={sections.reasoning}
        onToggle={() => toggleSection("reasoning")}
      >
        <div className="space-y-3">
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
      </DisclosureSection>

      <DisclosureSection
        title="Source Messages"
        description="Traceability back to the conversations that informed the detection, wording, and urgency of this work item."
        meta={`${task.sourceMessages.length} ${task.sourceMessages.length === 1 ? "message" : "messages"}`}
        open={sections.sources}
        onToggle={() => toggleSection("sources")}
      >
        <SourceMessageList board={board} messages={task.sourceMessages} />
      </DisclosureSection>

      <DisclosureSection
        title="Progress Timeline"
        description="Detection, approvals, owner changes, and execution signals in one readable timeline."
        meta={`${task.timeline.length} ${task.timeline.length === 1 ? "event" : "events"}`}
        open={sections.timeline}
        onToggle={() => toggleSection("timeline")}
      >
        <Timeline events={task.timeline} />
      </DisclosureSection>

      <DisclosureSection
        title="Next Moves"
        description="Suggested follow-up options that can help move the task from evidence to action."
        meta={`${task.nextMoves.length} ${task.nextMoves.length === 1 ? "action" : "actions"}`}
        open={sections.nextMoves}
        onToggle={() => toggleSection("nextMoves")}
      >
        <NextMovesPanel actions={task.nextMoves} />
      </DisclosureSection>

      <DisclosureSection
        title="Outputs / Artifacts"
        description="Mock outputs showing how support material can materialize around the task without leaving the board context."
        meta={`${task.outputs.length} ${task.outputs.length === 1 ? "preview" : "previews"}`}
        open={sections.outputs}
        onToggle={() => toggleSection("outputs")}
      >
        <div className="grid gap-3">
          {task.outputs.map((output) => (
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
          ))}
        </div>
      </DisclosureSection>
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
