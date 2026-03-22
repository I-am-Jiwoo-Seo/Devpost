import { Fragment, ReactNode } from "react";
import { Hash, MessageSquareText } from "lucide-react";

import { Board, SourceMessage } from "@/lib/types";
import { formatTimestamp } from "@/lib/utils";

interface SourceMessageListProps {
  board: Board;
  messages: SourceMessage[];
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderHighlightedContent(content: string, highlights: string[]): ReactNode {
  if (!highlights.length) {
    return content;
  }

  const uniqueHighlights = [...new Set(highlights)].sort((left, right) => right.length - left.length);
  const pattern = new RegExp(`(${uniqueHighlights.map((item) => escapeRegExp(item)).join("|")})`, "gi");
  const parts = content.split(pattern);

  return parts.map((part, index) => {
    const isHighlight = uniqueHighlights.some(
      (candidate) => candidate.toLowerCase() === part.toLowerCase()
    );

    return isHighlight ? (
      <mark
        key={`${part}-${index}`}
        className="rounded-md bg-violet-100 px-1.5 py-0.5 font-medium text-slate-950"
      >
        {part}
      </mark>
    ) : (
      <Fragment key={`${part}-${index}`}>{part}</Fragment>
    );
  });
}

export function SourceMessageList({ board, messages }: SourceMessageListProps) {
  if (!messages.length) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-sm leading-6 text-slate-500">
        No grounded source messages are linked to this task yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
            <MessageSquareText className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Grounded in {messages.length} source {messages.length === 1 ? "message" : "messages"}
            </p>
            <p className="text-xs leading-5 text-slate-500">Each trace card links the task back to its synced workspace evidence.</p>
          </div>
        </div>
        <span className="inline-flex min-w-10 items-center justify-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
          {messages.length}
        </span>
      </div>

      <div className="space-y-3">
        {messages.map((message) => {
          const channel = board.channels.find((item) => item.id === message.channelId);

          return (
            <article
              key={message.id}
              className="rounded-3xl border border-slate-200 bg-white px-5 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                    <Hash className="size-3" />
                    #{channel?.name ?? message.channelId}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{message.userName}</p>
                    <p className="text-xs leading-5 text-slate-400">{formatTimestamp(message.timestamp)}</p>
                  </div>
                </div>
              </div>
              {message.contentHint ? (
                <span className="mt-4 inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  {message.contentHint}
                </span>
              ) : null}
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {renderHighlightedContent(message.content, message.highlights)}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

