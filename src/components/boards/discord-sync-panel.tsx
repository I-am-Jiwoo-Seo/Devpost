"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Hash,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import type { Channel, SourceMessage } from "@/lib/types";
import { cn, formatRelativeTime, formatTimestamp } from "@/lib/utils";

interface DiscordSyncPanelProps {
  boardId: string;
  channels: Channel[];
  lastSyncedAt: string;
  recentMessages: SourceMessage[];
}

interface SyncFeedback {
  tone: "error" | "success";
  text: string;
}

function getSelectedStoredChannel(channels: Channel[]): Channel | null {
  return (
    channels.find((channel) => channel.isSelected && channel.externalChannelId) ??
    channels.find((channel) => channel.externalChannelId) ??
    null
  );
}

function getChannelLabel(channels: Channel[], message: SourceMessage): string {
  const channel = channels.find((item) => item.id === message.channelId);
  return channel?.name ?? message.channelId;
}

export function DiscordSyncPanel({
  boardId,
  channels,
  lastSyncedAt,
  recentMessages,
}: DiscordSyncPanelProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const selectedStoredChannel = useMemo(() => getSelectedStoredChannel(channels), [channels]);
  const selectedChannelCount = useMemo(
    () => channels.filter((channel) => channel.isSelected && channel.externalChannelId).length,
    [channels]
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [feedback, setFeedback] = useState<SyncFeedback | null>(null);

  const isPending = isSyncing || isRefreshing;

  async function handleSync() {
    setIsSyncing(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/discord/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardId,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        channelsProcessed?: number;
        fetchedCount?: number;
        savedCount?: number;
        updatedCount?: number;
        duplicateCount?: number;
        pageCount?: number;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Discord sync failed.");
      }

      setFeedback({
        tone: "success",
        text: `Scanned ${payload.channelsProcessed ?? 0} channel${payload.channelsProcessed === 1 ? "" : "s"} across ${payload.pageCount ?? 0} pages, fetched ${payload.fetchedCount ?? 0} messages, saved ${payload.savedCount ?? 0} new rows, refreshed ${payload.updatedCount ?? 0} existing rows, and skipped ${payload.duplicateCount ?? 0} duplicates.`,
      });

      startRefreshTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error instanceof Error ? error.message : "Discord sync failed.",
      });
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              <RefreshCw className="size-3.5" />
              Discord Sync
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-950">Backfill Discord channel history</h2>
              <p className="text-sm text-slate-500">
                Page through the full accessible history of connected channels and persist anything not already stored.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">Last sync</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatRelativeTime(lastSyncedAt)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
              Sync target
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {selectedChannelCount > 0
                ? `${selectedChannelCount} selected connected channel${selectedChannelCount === 1 ? "" : "s"}`
                : selectedStoredChannel
                  ? `#${selectedStoredChannel.name}`
                  : "Default Discord channel"}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {selectedChannelCount > 0
                ? "The sync will backfill the full accessible history of every selected connected channel."
                : selectedStoredChannel?.externalChannelId
                  ? `Stored channel ${selectedStoredChannel.externalChannelId} will be backfilled.`
                  : "Using DISCORD_DEFAULT_CHANNEL_ID from the local environment."}
            </p>
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              onClick={handleSync}
              disabled={isPending}
              className="h-11 w-full rounded-2xl border border-slate-950 bg-slate-950 px-4 text-white shadow-[0_10px_25px_rgba(15,23,42,0.12)] hover:bg-slate-900 lg:w-auto"
            >
              {isPending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              {isPending ? "Syncing history..." : "Sync history"}
            </Button>
          </div>
        </div>

        {feedback ? (
          <div
            className={cn(
              "flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm",
              feedback.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            )}
          >
            {feedback.tone === "success" ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
            )}
            <p>{feedback.text}</p>
          </div>
        ) : null}

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <MessageSquareText className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Recent stored messages</p>
                <p className="text-xs leading-5 text-slate-500">
                  These are the latest Discord rows currently persisted for this workspace.
                </p>
              </div>
            </div>
            <span className="inline-flex min-w-10 items-center justify-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
              {recentMessages.length}
            </span>
          </div>

          {recentMessages.length ? (
            <div className="space-y-3">
              {recentMessages.map((message) => (
                <article
                  key={message.id}
                  className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
                        <Hash className="size-3" />
                        #{getChannelLabel(channels, message)}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{message.userName}</p>
                        <p className="text-xs leading-5 text-slate-400">
                          {formatTimestamp(message.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                  {message.contentHint ? (
                    <span className="mt-3 inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
                      {message.contentHint}
                    </span>
                  ) : null}
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {message.content}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-500">
              No Discord messages are stored for this workspace yet. Run a sync above to backfill this board from the connected channels.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
