import { History } from "lucide-react";

import { TimelineEvent } from "@/lib/types";
import { formatTimestamp } from "@/lib/utils";

interface TimelineProps {
  events: TimelineEvent[];
}

export function Timeline({ events }: TimelineProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <History className="size-4" />
        Progress timeline
      </div>
      <div className="space-y-4">
        {events.map((event, index) => (
          <div key={event.id} className="relative pl-8">
            {index < events.length - 1 ? (
              <div className="absolute left-[11px] top-7 h-[calc(100%+0.5rem)] w-px bg-slate-200" />
            ) : null}
            <div className="absolute left-0 top-1.5 flex size-6 items-center justify-center rounded-full border border-slate-200 bg-white">
              <div className="size-2 rounded-full bg-slate-950" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-950">{event.title}</p>
                <p className="text-xs text-slate-400">{formatTimestamp(event.timestamp)}</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-500">{event.description}</p>
              <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
                {event.actor}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
