import { Fragment, ReactNode } from "react";
import { Hash, MessageSquareText } from "lucide-react";

import { Card } from "@/components/ui/card";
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
      <mark key={`${part}-${index}`} className="rounded-md bg-sky-100 px-1 py-0.5 text-slate-950">
        {part}
      </mark>
    ) : (
      <Fragment key={`${part}-${index}`}>{part}</Fragment>
    );
  });
}

export function SourceMessageList({ board, messages }: SourceMessageListProps) {
  const groupedMessages = messages.reduce<Record<string, SourceMessage[]>>((accumulator, message) => {
    accumulator[message.channelId] = accumulator[message.channelId] || [];
    accumulator[message.channelId].push(message);
    return accumulator;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <MessageSquareText className="size-4" />
        Grounded in {messages.length} source messages
      </div>
      {Object.entries(groupedMessages).map(([channelId, channelMessages]) => {
        const channel = board.channels.find((item) => item.id === channelId);

        return (
          <div key={channelId} className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              <Hash className="size-3" />
              #{channel?.name ?? channelId}
            </div>
            <div className="space-y-3">
              {channelMessages.map((message) => (
                <Card key={message.id} className="rounded-2xl border-slate-200 p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <p className="font-medium text-slate-900">{message.userName}</p>
                    <p className="text-slate-400">{formatTimestamp(message.timestamp)}</p>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {renderHighlightedContent(message.content, message.highlights)}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
