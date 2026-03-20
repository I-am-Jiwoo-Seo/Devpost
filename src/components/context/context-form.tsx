"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Save, SlidersHorizontal, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Board, BoardContext, Priority, TaskType } from "@/lib/types";
import { priorityMeta } from "@/lib/utils";

interface ContextFormProps {
  board: Board;
}

const taskTypes: TaskType[] = ["task", "bug", "deadline", "decision", "idea"];
const sensitivities = ["Low", "Balanced", "High"] as const;

const selectClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-300 focus:ring-4 focus:ring-sky-100";

export function ContextForm({ board }: ContextFormProps) {
  const [context, setContext] = useState<BoardContext>(board.context);
  const [saving, setSaving] = useState(false);

  const saveContext = () => {
    setSaving(true);
    window.setTimeout(() => setSaving(false), 1000);
  };

  const updateGoal = (goalId: string, field: "title" | "dueDate" | "priority", value: string) => {
    setContext((current) => ({
      ...current,
      goals: current.goals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              [field]: field === "priority" ? (value as Priority) : value,
            }
          : goal
      ),
    }));
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        eyebrow="Board Context"
        title={`${board.name} context`}
        description="Context improves AI decision quality. Define the project, map channels to intent, and tune what the model should detect."
        actions={
          <>
            <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/80 px-4">
              <Link href={`/boards/${board.id}`}>
                <ArrowLeft className="size-4" />
                Back to board
              </Link>
            </Button>
            <Button className="rounded-xl px-4" onClick={saveContext}>
              <Save className="size-4" />
              {saving ? "Saving..." : "Save Context"}
            </Button>
          </>
        }
        meta={
          <div className="flex flex-wrap gap-2">
            <Badge className="border-sky-100 bg-sky-50 text-sky-700">
              <Sparkles className="size-3" />
              Context improves AI decision quality
            </Badge>
            <Badge className="bg-slate-50 text-slate-600">
              <SlidersHorizontal className="size-3" />
              Detection and behaviour settings are UI-only in this MVP
            </Badge>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Project Overview</CardTitle>
              <CardDescription>
                Describe what this Discord server is for so reasoning stays anchored to the real project context.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={context.projectOverview}
                onChange={(event) =>
                  setContext((current) => ({
                    ...current,
                    projectOverview: event.target.value,
                  }))
                }
                placeholder="Describe the purpose of this server, the current delivery phase, and what successful output looks like."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Goals & Priorities</CardTitle>
              <CardDescription>
                Set the goals and deadlines that should influence what the AI escalates first.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {context.goals.map((goal) => (
                <div key={goal.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[1.4fr_0.8fr_0.7fr]">
                  <Input
                    value={goal.title}
                    onChange={(event) => updateGoal(goal.id, "title", event.target.value)}
                  />
                  <Input
                    type="date"
                    value={goal.dueDate}
                    onChange={(event) => updateGoal(goal.id, "dueDate", event.target.value)}
                  />
                  <select
                    value={goal.priority}
                    onChange={(event) => updateGoal(goal.id, "priority", event.target.value)}
                    className={selectClassName}
                  >
                    {Object.keys(priorityMeta).map((priority) => (
                      <option key={priority} value={priority}>
                        {priorityMeta[priority as Priority].label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Team Roles</CardTitle>
              <CardDescription>
                Capture who owns delivery, review, and execution so suggested owners stay sensible.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {context.teamRoles.map((member) => (
                <div key={member.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[0.85fr_0.8fr_1fr]">
                  <Input value={member.name} readOnly />
                  <Input value={member.role} readOnly />
                  <Input value={member.focus} readOnly />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Channel Roles</CardTitle>
              <CardDescription>
                Map selected channels to purposes so the AI can interpret messages with better intent.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {context.channelRoles.map((channelRole) => {
                const channel = board.channels.find((item) => item.id === channelRole.channelId);

                return (
                  <div key={channelRole.channelId} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-950">#{channel?.name ?? channelRole.channelId}</p>
                    <Input
                      className="mt-3"
                      value={channelRole.purpose}
                      onChange={(event) =>
                        setContext((current) => ({
                          ...current,
                          channelRoles: current.channelRoles.map((role) =>
                            role.channelId === channelRole.channelId
                              ? { ...role, purpose: event.target.value }
                              : role
                          ),
                        }))
                      }
                    />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Detection Preferences</CardTitle>
              <CardDescription>
                Choose which kinds of work should be surfaced from Discord discussion.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {taskTypes.map((type) => {
                  const active = context.detectionPreferences[type];

                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setContext((current) => ({
                          ...current,
                          detectionPreferences: {
                            ...current.detectionPreferences,
                            [type]: !current.detectionPreferences[type],
                          },
                        }))
                      }
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                        active
                          ? "border-slate-950 bg-slate-950 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
                      }`}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI Behaviour Settings</CardTitle>
              <CardDescription>
                Tune how sensitive the model should be and how proactive execution support should look.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <p className="mb-3 text-sm font-medium text-slate-700">Sensitivity</p>
                <div className="flex flex-wrap gap-2">
                  {sensitivities.map((sensitivity) => {
                    const active = context.aiBehavior.sensitivity === sensitivity;

                    return (
                      <button
                        key={sensitivity}
                        type="button"
                        onClick={() =>
                          setContext((current) => ({
                            ...current,
                            aiBehavior: {
                              ...current.aiBehavior,
                              sensitivity,
                            },
                          }))
                        }
                        className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                          active
                            ? "border-slate-950 bg-slate-950 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
                        }`}
                      >
                        {sensitivity}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: "autoGroupRelatedDiscussion",
                    label: "Auto-group related discussion",
                    description: "Merge fragmented Discord threads into one AI-detected work item when signals align.",
                  },
                  {
                    key: "suggestActionsAutomatically",
                    label: "Suggest actions automatically",
                    description: "Show draft messages, owner suggestions, and execution checklists in the task drawer.",
                  },
                ].map((setting) => {
                  const active = context.aiBehavior[setting.key as keyof BoardContext["aiBehavior"]] as boolean;

                  return (
                    <button
                      key={setting.key}
                      type="button"
                      onClick={() =>
                        setContext((current) => ({
                          ...current,
                          aiBehavior: {
                            ...current.aiBehavior,
                            [setting.key]: !active,
                          },
                        }))
                      }
                      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-left transition hover:border-slate-300"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-950">{setting.label}</p>
                        <p className="mt-1 text-sm leading-6 text-slate-500">{setting.description}</p>
                      </div>
                      <span
                        className={`inline-flex h-7 w-12 items-center rounded-full p-1 transition ${
                          active ? "bg-slate-950" : "bg-slate-200"
                        }`}
                      >
                        <span
                          className={`size-5 rounded-full bg-white transition ${
                            active ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
