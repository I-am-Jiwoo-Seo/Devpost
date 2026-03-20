"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Bot, CalendarDays, CircleCheckBig, Sparkles, X } from "lucide-react";

import { NextMovesPanel } from "@/components/task/next-moves-panel";
import { SourceMessageList } from "@/components/task/source-message-list";
import { Timeline } from "@/components/task/timeline";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getTeamMember } from "@/lib/mock-data";
import { Board, Task } from "@/lib/types";
import { formatConfidence, formatDate, priorityMeta, statusMeta, taskTypeMeta } from "@/lib/utils";

interface TaskDetailDrawerProps {
  board: Board;
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskDetailDrawer({ board, task, open, onOpenChange }: TaskDetailDrawerProps) {
  const assignee = task ? getTeamMember(board, task.assigneeId) : null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full justify-end">
          <div className="h-full w-full max-w-[760px] border-l border-slate-200/80 bg-slate-50 shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
            <div className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white/80 px-6 py-5 backdrop-blur">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {task ? (
                      <>
                        <Badge className={taskTypeMeta[task.type].tone}>{taskTypeMeta[task.type].label}</Badge>
                        <Badge className={priorityMeta[task.priority].tone}>{priorityMeta[task.priority].label}</Badge>
                        <Badge className={statusMeta[task.status].tone}>{statusMeta[task.status].label}</Badge>
                      </>
                    ) : null}
                  </div>
                  <div>
                    <Dialog.Title className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
                      {task?.title ?? "Task details"}
                    </Dialog.Title>
                    <Dialog.Description className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                      {task?.latestUpdate ?? "Review AI reasoning, source messages, and suggested next moves."}
                    </Dialog.Description>
                  </div>
                </div>
                <Dialog.Close className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-slate-300 hover:text-slate-950">
                  <X className="size-4" />
                </Dialog.Close>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
                {task ? (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle>Overview</CardTitle>
                        <CardDescription>
                          AI-detected work with traceable reasoning, approval state, and execution metadata.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Assignee</p>
                            <div className="mt-3 flex items-center gap-3">
                              <div className="flex size-10 items-center justify-center rounded-2xl bg-slate-950 text-xs font-semibold text-white">
                                {assignee?.avatarFallback ?? "AI"}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-950">{assignee?.name ?? "Unassigned"}</p>
                                <p className="text-xs text-slate-500">{assignee?.role ?? "Awaiting owner"}</p>
                              </div>
                            </div>
                          </div>
                          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Confidence</p>
                            <p className="mt-3 text-sm font-medium text-slate-950">{formatConfidence(task.confidence)}</p>
                            <p className="mt-2 text-xs leading-5 text-slate-500">Why this task matters is grounded in real Discord signals.</p>
                          </div>
                          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:col-span-2 xl:col-span-1">
                            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Due date</p>
                            <div className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-950">
                              <CalendarDays className="size-4 text-slate-400" />
                              {formatDate(task.dueDate)}
                            </div>
                            <p className="mt-2 text-xs leading-5 text-slate-500">Human approval checkpoints stay visible before execution proceeds.</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>AI Reasoning</CardTitle>
                        <CardDescription>
                          Why Altermind surfaced this work item and why it matters right now.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="rounded-2xl border border-sky-100 bg-sky-50/80 p-4">
                          <div className="flex items-center gap-2 text-sm font-medium text-sky-800">
                            <Bot className="size-4" />
                            AI reasoning
                          </div>
                          <p className="mt-3 text-sm leading-7 text-slate-700">{task.aiReasoning}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-4">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                            <CircleCheckBig className="size-4 text-emerald-500" />
                            Why it matters
                          </div>
                          <p className="mt-3 text-sm leading-7 text-slate-600">{task.whyItMatters}</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Source Messages</CardTitle>
                        <CardDescription>
                          Traceability back to the Discord conversations that informed this item.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <SourceMessageList board={board} messages={task.sourceMessages} />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Progress Timeline</CardTitle>
                        <CardDescription>
                          Detection, approvals, owner changes, and execution events in one history.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Timeline events={task.timeline} />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Next Moves</CardTitle>
                        <CardDescription>
                          Suggested actions for moving this task toward completion.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <NextMovesPanel actions={task.nextMoves} />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Outputs / Artifacts</CardTitle>
                        <CardDescription>
                          Mock outputs showing how execution support can materialize around the task.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-3">
                          {task.outputs.map((output) => (
                            <div key={output.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                <Sparkles className="size-4 text-slate-400" />
                                {output.title}
                              </div>
                              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                                {output.content}
                              </p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
