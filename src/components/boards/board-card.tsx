import Link from "next/link";
import { ArrowRight, Clock3, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getBoardStats, getSelectedChannels, isBoardActive } from "@/lib/mock-data";
import { Board } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

interface BoardCardProps {
  board: Board;
}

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

export function BoardCard({ board }: BoardCardProps) {
  const stats = getBoardStats(board);
  const channels = getSelectedChannels(board);
  const active = isBoardActive(board);

  return (
    <Link href={`/boards/${board.id}`} className="group block h-full">
      <Card className="flex h-full flex-col rounded-[30px] border-slate-200/80 p-7 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_22px_56px_rgba(15,23,42,0.08)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-[22px] bg-slate-950 text-lg font-semibold tracking-tight text-white shadow-lg shadow-slate-950/10">
              {board.serverIcon}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-xl font-semibold tracking-tight text-slate-950">
                {board.name}
              </h3>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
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

        <p className="mt-6 min-h-[3.25rem] text-sm leading-7 text-slate-500">
          {board.aiSummary}
        </p>

        <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
          <li className="flex items-center gap-3">
            <span className="size-1.5 rounded-full bg-slate-300" />
            <span className="flex-1">Detected</span>
            <span className="font-semibold text-slate-950">{stats.detected}</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="size-1.5 rounded-full bg-slate-300" />
            <span className="flex-1">Waiting approval</span>
            <span className="font-semibold text-slate-950">{stats.waitingForApproval}</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="size-1.5 rounded-full bg-slate-300" />
            <span className="flex-1">In execution</span>
            <span className="font-semibold text-slate-950">{stats.inExecution}</span>
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-4 pt-8">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400">
              Members in chat
            </p>
            <div className="mt-3">
              <AvatarStack board={board} />
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">{channels.length} linked channels</p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition group-hover:text-slate-950">
              Open board
              <ArrowRight className="size-4" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function CreateBoardCard() {
  return (
    <Card className="flex h-full flex-col justify-between rounded-[30px] border-dashed border-slate-200 bg-slate-50/70 p-7">
      <div className="space-y-5">
        <div className="flex size-14 items-center justify-center rounded-[22px] border border-slate-200 bg-white text-slate-500 shadow-sm">
          <Plus className="size-5" />
        </div>
        <div className="space-y-2">
          <p className="text-xl font-semibold tracking-tight text-slate-950">Create new board</p>
          <p className="max-w-sm text-sm leading-7 text-slate-500">
            Add another Discord workspace and shape its AI context when you are ready to expand the hub.
          </p>
        </div>
      </div>

      <p className="mt-8 text-sm text-slate-400">Mock setup only. Edit board content in <code className="rounded bg-white px-1.5 py-0.5 text-[13px] text-slate-500">src/lib/mock-data.ts</code>.</p>
    </Card>
  );
}
