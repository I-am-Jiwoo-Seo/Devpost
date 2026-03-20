"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  Bot,
  Clock3,
  DownloadCloud,
  Hash,
  Layers3,
  Play,
  Settings2,
} from "lucide-react";

import { KanbanBoard } from "@/components/kanban/kanban-board";
import { PageHeader } from "@/components/layout/page-header";
import { TaskDetailDrawer } from "@/components/task/task-detail-drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatPill } from "@/components/ui/stat-pill";
import { getBoardStats, getSelectedChannels } from "@/lib/mock-data";
import { Board, Task } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

interface BoardDashboardProps {
  board: Board;
}

export function BoardDashboard({ board }: BoardDashboardProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const stats = getBoardStats(board);
  const selectedChannels = getSelectedChannels(board);

  const runHeaderAction = (label: string) => {
    setPendingAction(label);
    window.setTimeout(() => setPendingAction(null), 900);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="sticky top-4 z-20">
        <PageHeader
          eyebrow={`${board.category} Board`}
          title={board.name}
          description={board.subtitle}
          actions={
            <>
              <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/80 px-4">
                <Link href={`/boards/${board.id}/context`}>
                  <Settings2 className="size-4" />
                  Edit Context
                </Link>
              </Button>
              <Button
                variant="outline"
                className="rounded-xl border-slate-200 bg-white/80 px-4"
                onClick={() => runHeaderAction("Select Channels")}
              >
                <Hash className="size-4" />
                {pendingAction === "Select Channels" ? "Selecting..." : "Select Channels"}
              </Button>
              <Button
                variant="outline"
                className="rounded-xl border-slate-200 bg-white/80 px-4"
                onClick={() => runHeaderAction("Fetch Messages")}
              >
                <DownloadCloud className="size-4" />
                {pendingAction === "Fetch Messages" ? "Fetching..." : "Fetch Messages"}
              </Button>
              <Button className="rounded-xl px-4" onClick={() => runHeaderAction("Analyze")}>
                <Play className="size-4" />
                {pendingAction === "Analyze" ? "Analyzing..." : "Analyze"}
              </Button>
            </>
          }
          meta={
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-sky-100 bg-sky-50 text-sky-700">
                  <Bot className="size-3" />
                  AI-detected work
                </Badge>
                <Badge className="bg-slate-50 text-slate-600">
                  <Clock3 className="size-3" />
                  Last synced {formatRelativeTime(board.lastSyncedAt)}
                </Badge>
                <Badge className="bg-slate-50 text-slate-600">
                  <Layers3 className="size-3" />
                  {selectedChannels.length} selected channels inform this board
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedChannels.map((channel) => (
                  <Badge key={channel.id} className="bg-white/80 text-slate-600">
                    #{channel.name}
                  </Badge>
                ))}
              </div>
            </div>
          }
        />
      </div>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <StatPill label="Total tasks" value={stats.totalTasks} icon={<Layers3 className="size-4" />} />
        <StatPill label="Waiting approval" value={stats.waitingForApproval} icon={<Activity className="size-4" />} />
        <StatPill label="In execution" value={stats.inExecution} icon={<Play className="size-4" />} />
        <StatPill label="Completed this week" value={stats.completedThisWeek} icon={<Clock3 className="size-4" />} />
        <StatPill label="AI suggestions pending" value={stats.aiSuggestionsPending} icon={<Bot className="size-4" />} />
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Agent workflow board</h2>
            <p className="text-sm text-slate-500">
              This is not a generic kanban. It tracks grounded detection, approval checkpoints, and AI-assisted execution.
            </p>
          </div>
        </div>
        <KanbanBoard board={board} onSelectTask={setSelectedTask} />
      </section>

      <TaskDetailDrawer
        board={board}
        task={selectedTask}
        open={Boolean(selectedTask)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTask(null);
          }
        }}
      />
    </div>
  );
}
