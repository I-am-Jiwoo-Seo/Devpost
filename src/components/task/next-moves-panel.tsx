"use client";

import { useState } from "react";
import { CheckCircle2, LoaderCircle, Sparkles } from "lucide-react";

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

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Sparkles className="size-4" />
        Suggested next moves
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const isActive = activeActionId === action.id;
          const isComplete = completedActionId === action.id;

          return (
            <button
              key={action.id}
              type="button"
              onClick={() => runAction(action.id)}
              disabled={Boolean(activeActionId)}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-80"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-950">{action.label}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{action.description}</p>
                </div>
                {isActive ? (
                  <LoaderCircle className="size-4 animate-spin text-slate-400" />
                ) : isComplete ? (
                  <CheckCircle2 className="size-4 text-emerald-500" />
                ) : (
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                    UI only
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
