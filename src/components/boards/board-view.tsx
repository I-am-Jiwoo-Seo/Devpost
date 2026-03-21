"use client";

import { useEffect, useRef, useState } from "react";

import { BoardDashboard } from "@/components/boards/board-dashboard";
import { BoardHeader } from "@/components/boards/board-header";
import { Board } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

interface BoardViewProps {
  board: Board;
}

export function BoardView({ board }: BoardViewProps) {
  const [analysisState, setAnalysisState] = useState<"idle" | "loading" | "success">("idle");
  const [lastAnalyzedAt, setLastAnalyzedAt] = useState(board.lastSyncedAt);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleAnalyze = () => {
    if (analysisState === "loading") {
      return;
    }

    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }

    setAnalysisState("loading");

    window.setTimeout(() => {
      const timestamp = new Date().toISOString();
      setAnalysisState("success");
      setLastAnalyzedAt(timestamp);

      resetTimerRef.current = window.setTimeout(() => {
        setAnalysisState("idle");
      }, 2200);
    }, 1200);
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
            ? "Analyzing Discord signals..."
            : `Last analysis ${formatRelativeTime(lastAnalyzedAt)}`
        }
      />
    </div>
  );
}
