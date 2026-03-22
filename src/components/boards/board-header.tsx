"use client";

import Link from "next/link";
import { LoaderCircle, Play, Settings2 } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

interface BoardHeaderProps {
  boardId: string;
  title: string;
  description: string;
  analysisState: "idle" | "loading" | "success" | "error";
  onAnalyze: () => void;
}

const boardEyebrows: Record<string, string> = {
  "ai-encode-hackathon": "Hackathon Board",
  "seg-group-project": "Project Board",
  "data-science-coursework": "Coursework Board",
};

export function BoardHeader({ boardId, title, description, analysisState, onAnalyze }: BoardHeaderProps) {
  const eyebrow = boardEyebrows[boardId] ?? "Board";
  const analyzeLabel =
    analysisState === "loading"
      ? "Analyzing..."
      : analysisState === "success"
        ? "Updated just now"
        : analysisState === "error"
          ? "Retry Analyze"
          : "Analyze";

  return (
    <PageHeader
      eyebrow={eyebrow}
      title={title}
      description={description}
      actions={
        <div className="flex w-full flex-wrap justify-end gap-3 lg:w-auto">
          <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
            <Link href={`/boards/${boardId}/context`}>
              <Settings2 className="size-4" />
              Add Context
            </Link>
          </Button>
          <Button
            type="button"
            onClick={onAnalyze}
            disabled={analysisState === "loading"}
            className="rounded-xl border border-slate-950 bg-slate-950 px-4 text-white shadow-[0_10px_25px_rgba(15,23,42,0.16)] transition hover:bg-slate-900 focus-visible:ring-slate-300 active:translate-y-px disabled:cursor-wait disabled:opacity-100"
          >
            {analysisState === "loading" ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Play className="size-4" />
            )}
            {analyzeLabel}
          </Button>
        </div>
      }
    />
  );
}
