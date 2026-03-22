"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { BoardDashboard } from "@/components/boards/board-dashboard";
import { BoardHeader } from "@/components/boards/board-header";
import type { Board } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

interface BoardViewProps {
  board: Board;
}

type AsyncState = "idle" | "loading" | "success" | "error";

export function BoardView({ board }: BoardViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [analysisState, setAnalysisState] = useState<AsyncState>("idle");
  const [lastAnalyzedAt, setLastAnalyzedAt] = useState(board.lastSyncedAt);
  const [analysisFeedback, setAnalysisFeedback] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  const handleAnalyze = async () => {
    if (analysisState === "loading" || isRefreshing) {
      return;
    }

    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }

    setAnalysisState("loading");
    setAnalysisFeedback(null);

    try {
      const response = await fetch(`/api/workspaces/${board.id}/analyze`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        error?: string;
        summary?: string;
        tasksInserted?: number;
        completedAt?: string | null;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Analysis failed.");
      }

      const completedAt = payload.completedAt ?? new Date().toISOString();
      setAnalysisState("success");
      setLastAnalyzedAt(completedAt);
      setAnalysisFeedback(
        payload.summary?.trim() ||
          (payload.tasksInserted
            ? `Generated ${payload.tasksInserted} task proposals.`
            : "No new task proposals were generated.")
      );

      startRefreshTransition(() => {
        router.refresh();
      });

      resetTimerRef.current = window.setTimeout(() => {
        setAnalysisState("idle");
      }, 2400);
    } catch (error) {
      setAnalysisState("error");
      setAnalysisFeedback(error instanceof Error ? error.message : "Analysis failed.");
    }
  };

  return (
    <div className="space-y-6">
      <BoardHeader
        boardId={board.id}
        title={board.name}
        description={board.subtitle}
        analysisState={analysisState}
        onAnalyze={handleAnalyze}
      />
      <BoardDashboard
        board={board}
        analysisState={analysisState}
        lastAnalysisLabel={
          analysisState === "loading"
            ? "Analyzing workspace signals..."
            : analysisState === "error"
              ? analysisFeedback ?? "Analysis failed. Review the server logs and retry."
              : analysisFeedback ?? `Last analysis ${formatRelativeTime(lastAnalyzedAt)}`
        }
      />
    </div>
  );
}
