import { TimelineEvent } from "@/lib/types";
import { formatTimestamp } from "@/lib/utils";

interface TimelineProps {
  events: TimelineEvent[];
}

export function Timeline({ events }: TimelineProps) {
  if (!events.length) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm leading-6 text-slate-500">
        No lifecycle events have been persisted for this task yet.
      </div>
    );
  }

  return (
    <div className="relative space-y-4 pl-1">
      <div className="absolute bottom-0 left-[18px] top-2 w-px bg-slate-200" />
      {events.map((event) => (
        <div key={event.id} className="relative pl-12">
          <div className="absolute left-0 top-1 flex items-center justify-center">
            <div className="flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="size-2.5 rounded-full bg-slate-900" />
            </div>
          </div>

          <article className="rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-950">{event.title}</p>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">{event.actor}</p>
              </div>
              <p className="text-xs font-medium text-slate-400">{formatTimestamp(event.timestamp)}</p>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{event.description}</p>
          </article>
        </div>
      ))}
    </div>
  );
}
