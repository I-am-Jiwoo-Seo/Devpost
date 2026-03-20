"use client";

import { useState } from "react";
import { Activity, Play, Search, ShieldCheck } from "lucide-react";

import { BoardCard, CreateBoardCard } from "@/components/boards/board-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Board } from "@/lib/types";
import { getBoardStats, isBoardActive } from "@/lib/mock-data";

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
      board.aiSummary,
      board.subtitle,
      ...board.members.map((member) => member.name),
      ...board.channels.map((channel) => channel.name),
    ]
      .join(" ")
      .toLowerCase();

    const matchesQuery = haystack.includes(query.toLowerCase());

    const matchesFilter =
      filter === "all"
        ? true
        : filter === "active"
          ? isBoardActive(board)
          : filter === "needs_approval"
            ? stats.waitingForApproval > 0
            : stats.inExecution > 0;

    return matchesQuery && matchesFilter;
  });

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow="Board Hub"
        title="Choose a Discord workspace"
        description="A cleaner overview of each server, with AI-detected work, approval pressure, and recent team activity visible at a glance."
        actions={
          <>
            <Button variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
              <ShieldCheck className="size-4" />
              Review approvals
            </Button>
            <Button variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
              <Play className="size-4" />
              Analyze boards
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-4 rounded-[28px] border border-white/70 bg-white/55 p-4 shadow-sm backdrop-blur sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search servers, members, or AI summaries"
            className="border-white bg-white/85 pl-11"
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
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-slate-950 text-white shadow-sm"
                    : "bg-white/70 text-slate-500 hover:bg-white hover:text-slate-950"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
        {filteredBoards.length ? (
          <>
            {filteredBoards.map((board) => (
              <BoardCard key={board.id} board={board} />
            ))}
            <CreateBoardCard />
          </>
        ) : (
          <div className="md:col-span-2 2xl:col-span-3">
            <EmptyState
              title="No boards match this view"
              description="Try a broader search or switch filters to bring more workspaces back into view."
              action={
                <Button
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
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
