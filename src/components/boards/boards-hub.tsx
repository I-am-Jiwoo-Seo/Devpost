"use client";

import { useState } from "react";
import { Activity, Play, Search, ShieldCheck } from "lucide-react";

import { BoardCard, CreateBoardCard } from "@/components/boards/board-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Board } from "@/lib/types";
import { getBoardStats } from "@/lib/mock-data";

const filters = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "needs_approval", label: "Needs Approval" },
  { id: "in_execution", label: "In Execution" },
] as const;

interface BoardsHubProps {
  boards: Board[];
}

export function BoardsHub({ boards }: BoardsHubProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");

  const filteredBoards = boards.filter((board) => {
    const stats = getBoardStats(board);
    const haystack = [
      board.name,
      board.subtitle,
      ...board.channels.map((channel) => channel.name),
    ]
      .join(" ")
      .toLowerCase();

    const matchesQuery = haystack.includes(query.toLowerCase());

    const matchesFilter =
      filter === "all"
        ? true
        : filter === "active"
          ? stats.totalTasks > 0
          : filter === "needs_approval"
            ? stats.waitingForApproval > 0
            : stats.inExecution > 0;

    return matchesQuery && matchesFilter;
  });

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        eyebrow="Board Hub"
        title="Discord workspaces, organized as AI boards"
        description="Each board maps to one Discord server. Selected channels inform this board, while AI-detected work moves through approval-aware execution states."
        actions={
          <>
            <Button variant="outline" className="rounded-xl border-slate-200 bg-white/80 px-4">
              <ShieldCheck className="size-4" />
              Review approvals
            </Button>
            <Button className="rounded-xl px-4">
              <Play className="size-4" />
              Analyze boards
            </Button>
          </>
        }
      />

      <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-xl flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by server, channel, or project context"
              className="pl-11"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((item) => {
              const active = item.id === filter;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[repeat(3,minmax(0,1fr))]">
        {filteredBoards.length ? (
          <>
            {filteredBoards.map((board) => (
              <BoardCard key={board.id} board={board} />
            ))}
            <CreateBoardCard />
          </>
        ) : (
          <div className="xl:col-span-3">
            <EmptyState
              title="No boards match this view"
              description="Try a broader search or switch filters to see more Discord workspaces with AI-detected work in flight."
              action={
                <Button variant="outline" className="rounded-xl" onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}>
                  <Activity className="size-4" />
                  Reset filters
                </Button>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
