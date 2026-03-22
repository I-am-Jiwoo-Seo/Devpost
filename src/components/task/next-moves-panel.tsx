"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle, Sparkles } from "lucide-react";

import { SuggestedAction } from "@/lib/types";

interface NextMovesPanelProps {
  actions: SuggestedAction[];
}

export function NextMovesPanel({ actions }: NextMovesPanelProps) {
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const [completedActionId, setCompletedActionId] = useState<string | null>(null);

  const runAction = (actionId: string) => {
    setActiveActionId(actionId);
    setCompletedActionId(null);

    window.setTimeout(() => {
      setActiveActionId(null);
      setCompletedActionId(actionId);
    }, 900);
  };

  if (!actions.length) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm leading-6 text-slate-500">
        No persisted next-step actions are attached to this task yet.
      </div>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {actions.map((action) => {
        const isActive = activeActionId === action.id;
        const isComplete = completedActionId === action.id;

        return (
          <button
            key={action.id}
            type="button"
            onClick={() => runAction(action.id)}
            disabled={Boolean(activeActionId)}
            className="group flex w-full items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white px-5 py-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)] disabled:cursor-wait disabled:opacity-80"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 transition group-hover:bg-slate-900 group-hover:text-white">
                  <Sparkles className="size-4" />
                </div>
                <p className="text-sm font-semibold text-slate-950">{action.label}</p>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                  Suggested
                </span>
              </div>
              <p className="text-sm leading-6 text-slate-500">{action.description}</p>
            </div>

            <div className="mt-1 shrink-0 text-slate-400 transition group-hover:text-slate-700">
              {isActive ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : isComplete ? (
                <CheckCircle2 className="size-4 text-emerald-500" />
              ) : (
                <ArrowRight className="size-4" />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
