import Link from "next/link";
import { ArrowRight, CircleAlert, Clock3, Plus, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getBoardStats, getSelectedChannels, isBoardActive } from "@/lib/mock-data";
import { Board, BoardStats } from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

interface BoardCardProps {
  board: Board;
}

type InsightTone = "informational" | "actionable";

function AvatarStack({ board }: { board: Board }) {
  const visibleMembers = board.members.slice(0, 4);
  const overflow = Math.max(board.members.length - visibleMembers.length, 0);

  return (
    <div className="flex items-center">
      {visibleMembers.map((member, index) => (
        <div
          key={member.id}
          className="-ml-2 first:ml-0"
          style={{ zIndex: visibleMembers.length - index }}
        >
          <div className="flex size-10 items-center justify-center rounded-full border-2 border-white bg-slate-950 text-[11px] font-semibold text-white shadow-sm">
            {member.avatarFallback}
          </div>
        </div>
      ))}
      {overflow > 0 ? (
        <div className="-ml-2 flex size-10 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[11px] font-semibold text-slate-600 shadow-sm">
          +{overflow}
        </div>
      ) : null}
    </div>
  );
}

function WorkspaceSignalBar({ stats }: { stats: BoardStats }) {
  const segments = [
    {
      key: "detected",
      shortLabel: "detected",
      value: stats.detected,
      tone: "bg-slate-400/90",
      pillTone: "bg-slate-100 text-slate-700",
    },
    {
      key: "waiting",
      shortLabel: "waiting",
      value: stats.waitingForApproval,
      tone: "bg-amber-300/90",
      pillTone: "bg-amber-50 text-amber-700",
    },
    {
      key: "execution",
      shortLabel: "execution",
      value: stats.inExecution,
      tone: "bg-indigo-400/90",
      pillTone: "bg-indigo-50 text-indigo-700",
    },
  ];

  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const fallbackWidth = 100 / segments.length;

  return (
    <div className="space-y-3">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
        {segments.map((segment) => {
          const width = total > 0 ? (segment.value / total) * 100 : fallbackWidth;

          return (
            <div
              key={segment.key}
              className={cn("h-full transition-all duration-300", segment.tone, segment.value === 0 && "opacity-35")}
              style={{ width: `${width}%` }}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 text-xs font-medium">
        {segments.map((segment) => (
          <span
            key={segment.key}
            className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", segment.pillTone)}
          >
            <span className="capitalize">{segment.shortLabel}</span>
            <span className="text-slate-900">{segment.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function getAiActivityLine(board: Board, stats: BoardStats) {
  if (board.id === "ai-encode-hackathon") {
    return "AI recently surfaced approval pressure across sponsor and delivery threads.";
  }

  if (board.id === "seg-group-project") {
    return "AI is tracking delivery blockers and supervisor-driven approval signals across the workspace.";
  }

  if (stats.waitingForApproval > 0) {
    return `AI detected ${stats.waitingForApproval} approval signal${stats.waitingForApproval === 1 ? "" : "s"} that still need a decision.`;
  }

  if (stats.inExecution > 0) {
    return `AI is tracking ${stats.inExecution} active execution signal${stats.inExecution === 1 ? "" : "s"} across linked channels.`;
  }

  return `AI detected ${stats.detected} workflow signal${stats.detected === 1 ? "" : "s"} in the latest workspace activity.`;
}

function getInsightTone(insight: string): InsightTone {
  const actionableKeywords = ["approval", "decision", "needs", "requires", "pending"];
  const normalizedInsight = insight.toLowerCase();

  return actionableKeywords.some((keyword) => normalizedInsight.includes(keyword))
    ? "actionable"
    : "informational";
}

export function BoardCard({ board }: BoardCardProps) {
  const stats = getBoardStats(board);
  const channels = getSelectedChannels(board);
  const active = isBoardActive(board);
  const aiActivityLine = getAiActivityLine(board, stats);
  const insightTone = getInsightTone(aiActivityLine);
  const actionableInsight = insightTone === "actionable";

  return (
    <Link href={`/boards/${board.id}`} className="group block h-full">
      <Card className="relative flex h-full flex-col rounded-[30px] border-slate-200/80 bg-white/92 p-7 transition duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_60px_rgba(15,23,42,0.10)]">
        <div className="pointer-events-none absolute inset-x-7 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent opacity-70" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-[22px] bg-slate-950 text-lg font-semibold tracking-tight text-white shadow-lg shadow-slate-950/10">
              {board.serverIcon}
            </div>
            <div className="min-w-0 space-y-2">
              <h3 className="truncate text-xl font-semibold tracking-tight text-slate-950">
                {board.name}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock3 className="size-3.5" />
                Last active {formatRelativeTime(board.lastMessageAt)}
              </div>
            </div>
          </div>
          <Badge
            className={active
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-100 text-slate-500"}
          >
            {active ? "Active" : "Inactive"}
          </Badge>
        </div>

        <div className="mt-6">
          <div
            className={cn(
              "rounded-2xl border px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition",
              actionableInsight
                ? "border-amber-200/80 bg-amber-50/80 hover:border-amber-300/80 hover:shadow-[0_6px_18px_rgba(245,158,11,0.08)]"
                : "border-sky-200/70 bg-sky-50/75 hover:border-sky-300/70"
            )}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 text-slate-400">
                {actionableInsight ? (
                  <CircleAlert className="size-4 text-amber-500" />
                ) : (
                  <Sparkles className="size-4 text-sky-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn("line-clamp-2 text-sm leading-6 text-slate-600", actionableInsight && "text-slate-700")}>
                  {aiActivityLine}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Workflow signals
            </p>
            <p className="text-xs font-medium text-slate-400">{stats.totalTasks} tracked items</p>
          </div>
          <WorkspaceSignalBar stats={stats} />
        </div>

        <div className="mt-auto flex items-end justify-between gap-4 pt-8">
          <div className="min-w-0 space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400">
              Members in chat
            </p>
            <div className="flex items-center gap-3">
              <AvatarStack board={board} />
              <p className="text-xs text-slate-400">{channels.length} linked channels</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition group-hover:text-slate-950">
              <span>Open board</span>
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function CreateBoardCard() {
  return (
    <Card className="group flex h-full flex-col justify-between rounded-[30px] border-2 border-dashed border-slate-200 bg-slate-50/75 p-7 transition duration-200 hover:-translate-y-1 hover:border-slate-300 hover:bg-white/80 hover:shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
      <div className="space-y-5">
        <div className="flex size-14 items-center justify-center rounded-[22px] border border-slate-200 bg-white text-slate-500 shadow-sm transition group-hover:border-slate-300 group-hover:text-slate-900">
          <Plus className="size-5" />
        </div>
        <div className="space-y-2">
          <p className="text-xl font-semibold tracking-tight text-slate-950">Create new board</p>
          <p className="max-w-sm text-sm leading-7 text-slate-500">
            Add another Discord workspace and shape its AI context when you are ready to expand the hub.
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        <p className="text-sm text-slate-400">
          Mock setup only. Edit board content in <code className="rounded bg-white px-1.5 py-0.5 text-[13px] text-slate-500">src/lib/mock-data.ts</code>.
        </p>
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition group-hover:text-slate-950">
          <span>Create board</span>
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </div>
      </div>
    </Card>
  );
}
