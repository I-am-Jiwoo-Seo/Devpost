import { ArrowRight, Bot, MessageSquareText, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getTeamMember } from "@/lib/mock-data";
import { Board, Task } from "@/lib/types";
import { formatConfidence, priorityMeta, taskTypeMeta } from "@/lib/utils";

interface TaskCardProps {
  board: Board;
  task: Task;
  onSelect: (task: Task) => void;
}

export function TaskCard({ board, task, onSelect }: TaskCardProps) {
  const assignee = getTeamMember(board, task.assigneeId);
  const channels = task.sourceChannelIds
    .map((channelId) => board.channels.find((channel) => channel.id === channelId))
    .filter((channel): channel is Board["channels"][number] => Boolean(channel));

  return (
    <button
      type="button"
      onClick={() => onSelect(task)}
      className="text-left"
    >
      <Card className="rounded-[24px] p-4 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_50px_rgba(15,23,42,0.08)]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge className={taskTypeMeta[task.type].tone}>{taskTypeMeta[task.type].label}</Badge>
              <Badge className={priorityMeta[task.priority].tone}>{priorityMeta[task.priority].label}</Badge>
              <Badge className="border-sky-100 bg-sky-50 text-sky-700">
                <Bot className="size-3" />
                AI detected
              </Badge>
            </div>
            <div>
              <h3 className="text-[15px] font-semibold leading-6 text-slate-950">{task.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{task.latestUpdate}</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-slate-300" />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Confidence</p>
            <p className="mt-1 text-sm font-medium text-slate-700">{formatConfidence(task.confidence)}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <MessageSquareText className="size-4 text-slate-400" />
            Grounded in {task.sourceMessages.length} source messages
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {channels.map((channel) => (
            <Badge key={channel.id} className="bg-slate-50 text-slate-600">
              #{channel.name}
            </Badge>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {assignee ? (
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-2xl bg-slate-950 text-xs font-semibold text-white">
                {assignee.avatarFallback}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">{assignee.name}</p>
                <p className="text-xs text-slate-500">{assignee.role}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No owner assigned yet</p>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            <Sparkles className="size-3" />
            Suggested next moves ready
          </div>
        </div>
      </Card>
    </button>
  );
}
