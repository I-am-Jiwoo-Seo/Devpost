import Link from "next/link";
import { ArrowUpRight, Clock3, Hash, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getBoardStats, getSelectedChannels } from "@/lib/mock-data";
import { Board } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

interface BoardCardProps {
  board: Board;
}

export function BoardCard({ board }: BoardCardProps) {
  const stats = getBoardStats(board);
  const channels = getSelectedChannels(board);

  return (
    <Card className="group flex h-full flex-col p-6 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_50px_rgba(15,23,42,0.08)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex size-14 items-center justify-center rounded-3xl bg-slate-950 text-lg font-semibold tracking-tight text-white shadow-lg shadow-slate-950/10">
            {board.serverIcon}
          </div>
          <div className="space-y-2">
            <div className="space-y-1">
              <p className="text-lg font-semibold text-slate-950">{board.name}</p>
              <p className="max-w-sm text-sm leading-6 text-slate-500">
                {board.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge className="bg-slate-50 text-slate-600">{board.category}</Badge>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1">
                <Hash className="size-3" />
                {channels.length} linked channels
              </span>
            </div>
          </div>
        </div>
        <ArrowUpRight className="size-4 text-slate-300 transition group-hover:text-slate-500" />
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Detected</p>
          <p className="mt-2 text-xl font-semibold text-slate-950">{stats.detected}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/70 px-3 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-amber-500">Waiting Approval</p>
          <p className="mt-2 text-xl font-semibold text-slate-950">{stats.waitingForApproval}</p>
        </div>
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-3 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-indigo-500">In Execution</p>
          <p className="mt-2 text-xl font-semibold text-slate-950">{stats.inExecution}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {channels.slice(0, 4).map((channel) => (
          <Badge key={channel.id} className="bg-slate-50 text-slate-600">
            #{channel.name}
          </Badge>
        ))}
        {channels.length > 4 ? (
          <Badge className="bg-slate-50 text-slate-500">+{channels.length - 4} more</Badge>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-4 pt-6">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Clock3 className="size-4" />
          Last synced {formatRelativeTime(board.lastSyncedAt)}
        </div>
        <Button asChild className="rounded-xl px-4">
          <Link href={`/boards/${board.id}`}>Open board</Link>
        </Button>
      </div>
    </Card>
  );
}

export function CreateBoardCard() {
  return (
    <Card className="flex h-full flex-col justify-between border-dashed bg-slate-50/70 p-6">
      <div className="space-y-5">
        <div className="flex size-14 items-center justify-center rounded-3xl border border-slate-200 bg-white text-slate-500">
          <Plus className="size-6" />
        </div>
        <div className="space-y-2">
          <p className="text-lg font-semibold text-slate-950">Create New Board</p>
          <p className="text-sm leading-6 text-slate-500">
            Start a new Discord workspace mapping with selected channels, traceable AI-detected work, and context-aware approvals.
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm leading-6 text-slate-500">
        UI-only in this MVP. Use mock data in <code className="rounded bg-slate-100 px-1 py-0.5 text-[13px]">src/lib/mock-data.ts</code> to extend boards.
      </div>
    </Card>
  );
}
