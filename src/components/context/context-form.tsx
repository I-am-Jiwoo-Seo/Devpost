"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Save, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Board, BoardContext } from "@/lib/types";

interface ContextFormProps {
  board: Board;
}

const emptyUnderstandingMarkdown = `## Waiting for context
Add a clear project description so Altermind can interpret board activity with the right working model.

### What helps
- The kind of team using this board
- What AI should pay attention to
- Why human approval matters before work becomes actionable`;

const defaultUnderstandingMarkdown = `## Summary
This project is a hackathon workflow tool focused on turning conversation context into grounded task proposals.

## Key Points
- AI should use project context to interpret board activity correctly
- The system should stay grounded in the team's working model
- Human approval is important before work becomes actionable

## Workflow
Context → AI interpretation → board reasoning → human review

## Constraints
- Keep outputs grounded in the provided project context
- Avoid overreaching beyond what the context supports`;

function getContextQuality(projectOverview: string) {
  const trimmed = projectOverview.trim();
  const detailSignals = ["approval", "task", "deadline", "bug", "discord", "project", "context"];
  const matchedSignals = detailSignals.filter((signal) =>
    trimmed.toLowerCase().includes(signal)
  ).length;

  if (trimmed.length >= 140 && matchedSignals >= 3) {
    return {
      label: "Strong",
      badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
      hint: "This gives AI enough grounding to interpret work signals with more confidence.",
    };
  }

  return {
    label: "Weak",
    badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
    hint: "Add team context, workflow expectations, and approval rules to make this more useful.",
  };
}

function getUnderstandingMarkdown(projectOverview: string) {
  if (!projectOverview.trim()) {
    return emptyUnderstandingMarkdown;
  }

  return defaultUnderstandingMarkdown;
}

export function ContextForm({ board }: ContextFormProps) {
  const [context, setContext] = useState<BoardContext>(board.context);
  const [saving, setSaving] = useState(false);

  const quality = useMemo(() => getContextQuality(context.projectOverview), [context.projectOverview]);
  const understandingMarkdown = useMemo(
    () => getUnderstandingMarkdown(context.projectOverview),
    [context.projectOverview]
  );

  const saveContext = () => {
    setSaving(true);
    window.setTimeout(() => setSaving(false), 1000);
  };

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow="Board Context"
        title={`${board.name} context`}
        description="Define the context AI should use when interpreting board activity and reasoning about work on this server."
        className="border-slate-200/70 bg-white/72"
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
      />

      <div className="mx-auto w-full max-w-6xl">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className="rounded-[28px] border border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.88),rgba(248,250,252,0.9))] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_16px_40px_rgba(15,23,42,0.04)] sm:p-7">
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
                  <Sparkles className="size-3.5" />
                  AI Context
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-950">AI Context</h2>
                  <p className="max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">
                    Describe the project context that AI should use when interpreting board activity.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <Textarea
                  className="min-h-[320px] rounded-[24px] border-slate-200 bg-white px-5 py-4 text-base leading-7 shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-slate-300 focus:ring-sky-100"
                  value={context.projectOverview}
                  onChange={(event) =>
                    setContext((current) => ({
                      ...current,
                      projectOverview: event.target.value,
                    }))
                  }
                  placeholder="e.g. We are a hackathon team using Discord to coordinate project work. AI should identify actionable tasks, bugs, and deadlines from our conversations, but nothing becomes a task without human approval."
                />

                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${quality.badgeClassName}`}>
                      {quality.label}
                    </span>
                    <p className="text-sm text-slate-600">Context quality</p>
                  </div>
                  <p className="max-w-md text-sm leading-6 text-slate-500">{quality.hint}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200/70 bg-white/78 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_16px_40px_rgba(15,23,42,0.04)] sm:p-7">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
                  Generated from current context
                </p>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-950">AI Understanding</h2>
                </div>
              </div>

              <div className="rounded-[24px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(255,255,255,0.98))] px-5 py-5 transition-all duration-200">
                <div className="space-y-4 text-[15px] leading-7 text-slate-600">
                  <ReactMarkdown
                    components={{
                      h2: ({ children }) => (
                        <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-950 first:mt-0">
                          {children}
                        </h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500 first:mt-0">
                          {children}
                        </h3>
                      ),
                      p: ({ children }) => <p className="text-[15px] leading-7 text-slate-600">{children}</p>,
                      ul: ({ children }) => <ul className="space-y-2 pl-5 text-[15px] leading-7 text-slate-600">{children}</ul>,
                      li: ({ children }) => <li className="marker:text-slate-400">{children}</li>,
                    }}
                  >
                    {understandingMarkdown}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

