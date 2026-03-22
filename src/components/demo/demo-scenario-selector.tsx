"use client";

import { PlayCircle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { type DemoScenarioSummary } from "@/lib/demo/workflow-fixtures";

interface DemoScenarioSelectorProps {
  scenarios: readonly DemoScenarioSummary[];
  activeScenarioId: string | null;
  pending: boolean;
  onSelect: (scenarioId: DemoScenarioSummary["id"]) => void;
}

export function DemoScenarioSelector({
  scenarios,
  activeScenarioId,
  pending,
  onSelect,
}: DemoScenarioSelectorProps) {
  if (!scenarios.length) {
    return null;
  }

  return (
    <Card className="border-sky-200 bg-sky-50/70 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
        <Sparkles className="size-4 text-sky-600" />
        Demo quick start
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Demo mode is explicit. These scenarios are presentation-safe shortcuts and are labeled when they simulate permissions, Google readiness, or provider outputs.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {scenarios.map((scenario) => (
          <article
            key={scenario.id}
            className={`rounded-2xl border p-4 ${
              activeScenarioId === scenario.id
                ? "border-sky-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                : "border-slate-200 bg-white/90"
            }`}
          >
            <p className="text-sm font-semibold text-slate-950">{scenario.shortLabel}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{scenario.description}</p>
            <p className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-400">
              {scenario.simulated ? "Simulated execution" : "Real analysis path"}
            </p>
            <Button
              type="button"
              variant={activeScenarioId === scenario.id ? "default" : "outline"}
              className="mt-4 rounded-xl"
              disabled={pending}
              onClick={() => onSelect(scenario.id)}
            >
              <PlayCircle className="size-4" />
              {scenario.label}
            </Button>
          </article>
        ))}
      </div>
    </Card>
  );
}
