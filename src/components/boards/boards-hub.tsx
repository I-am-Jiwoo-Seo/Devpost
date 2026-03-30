"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Plus } from "lucide-react";

import { BoardCard, CreateBoardCard } from "@/components/boards/board-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getBoardStats, isBoardActive } from "@/lib/board-selectors";
import { Board } from "@/lib/types";

const filters = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "waiting_approval", label: "Waiting Approval" },
  { id: "executed", label: "Executed" },
  { id: "dismissed", label: "Dismissed" },
] as const;

interface BoardsHubProps {
  boards: Board[];
}

export function BoardsHub({ boards }: BoardsHubProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");

  const filteredBoards = boards.filter((board) => {
    const stats = getBoardStats(board);

    return filter === "all"
      ? true
      : filter === "active"
        ? isBoardActive(board)
        : filter === "waiting_approval"
          ? stats.waitingApproval > 0
          : filter === "executed"
            ? stats.executed > 0
            : stats.dismissed > 0;
  });

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow="Board Hub"
        title="Choose a workspace"
        description="AI surfaces review-ready work, execution outputs, and dismissed history across your connected workspaces."
        actions={
          <div className="flex w-full flex-wrap gap-2 lg:w-auto lg:justify-end">
            <Button className="rounded-xl" onClick={() => router.push("/boards/new")}>
              <Plus className="size-4" />
              Add Workspace
            </Button>
            {filters.map((item) => {
              const active = item.id === filter;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-slate-950 text-white shadow-sm"
                      : "bg-white/75 text-slate-500 hover:bg-white hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
        {filteredBoards.length ? (
          <>
            {filteredBoards.map((board) => (
              <BoardCard key={board.id} board={board} />
            ))}
            <CreateBoardCard onCreate={() => router.push("/boards/new")} />
          </>
        ) : (
          <div className="md:col-span-2 2xl:col-span-3">
            <EmptyState
              title="No boards match this view"
              description="Switch filters to bring more workspaces back into view, or create a new one from the Slack demo onboarding flow."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button className="rounded-xl" onClick={() => router.push("/boards/new")}>
                    <Plus className="size-4" />
                    Add Workspace
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => setFilter("all")}
                  >
                    <Activity className="size-4" />
                    Reset filters
                  </Button>
                </div>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
