"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type DrawerLifecycleStage = "waiting_approval" | "executed" | "dismissed";

const steps: Array<{ key: DrawerLifecycleStage; label: string }> = [
  { key: "waiting_approval", label: "Review" },
  { key: "executed", label: "Executed" },
  { key: "dismissed", label: "Dismissed" },
];

function getProgressTone(stage: DrawerLifecycleStage) {
  if (stage === "waiting_approval") {
    return "bg-amber-400";
  }

  if (stage === "executed") {
    return "bg-indigo-500";
  }

  return "bg-slate-500";
}

export function WorkflowStepper({ stage }: { stage: DrawerLifecycleStage }) {
  const currentIndex = steps.findIndex((step) => step.key === stage);
  const progressWidth = `${(currentIndex / (steps.length - 1)) * 100}%`;

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
            Workflow
          </p>
          <h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-950">
            Review status
          </h3>
        </div>

        <div className="relative">
          <div className="absolute left-[16.666%] right-[16.666%] top-5 h-px bg-slate-200" />
          <div
            className={cn(
              "absolute left-[16.666%] top-5 h-px transition-[width] duration-300",
              getProgressTone(stage)
            )}
            style={{ width: `calc(${progressWidth} * 0.6667)` }}
          />

          <ol className="grid grid-cols-3 gap-3">
            {steps.map((step, index) => {
              const isComplete = index < currentIndex;
              const isCurrent = index === currentIndex;

              return (
                <li key={step.key} className="relative z-[1] flex flex-col items-center gap-3 text-center">
                  <div
                    className={cn(
                      "flex size-10 items-center justify-center rounded-full border text-sm font-semibold shadow-[0_6px_16px_rgba(15,23,42,0.05)]",
                      isComplete
                        ? "border-slate-950 bg-slate-950 text-white"
                        : isCurrent
                          ? step.key === "waiting_approval"
                            ? "border-amber-300 bg-amber-400 text-white"
                            : step.key === "executed"
                              ? "border-indigo-400 bg-indigo-500 text-white"
                              : "border-slate-400 bg-slate-500 text-white"
                          : "border-slate-200 bg-white text-slate-400"
                    )}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    {isComplete ? <Check className="size-4" /> : index + 1}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">{step.label}</p>
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
                      {isCurrent ? "Current" : isComplete ? "Complete" : "Upcoming"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
