"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Waypoints,
} from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { DiscordChannelRecord, DiscordGuildRecord } from "@/lib/discord/types";

interface GuildsResponse {
  guilds?: DiscordGuildRecord[];
  error?: string;
}

interface ChannelsResponse {
  channels?: DiscordChannelRecord[];
  error?: string;
}

interface OnboardResponse {
  boardId?: string;
  error?: string;
}

const oauthStartHref = "/api/discord/oauth/start?returnTo=/boards/new";

function formatFlowError(error: string | null): string | null {
  if (!error) {
    return null;
  }

  switch (error) {
    case "discord_oauth_exchange_failed":
      return "Discord sign-in failed during token exchange. Retry the connection flow.";
    case "discord_oauth_state_mismatch":
      return "Discord sign-in expired before completion. Start the connection flow again.";
    case "discord_install_interrupted":
      return "Discord server install did not complete. Retry the install step for the selected server.";
    case "discord_install_missing_guild":
      return "Choose a Discord server before starting the install step.";
    case "access_denied":
      return "Discord access was denied before onboarding could continue.";
    default:
      return "Discord onboarding failed. Retry the connection flow.";
  }
}

function buildGuildIconFallback(name: string): string {
  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DG"
  );
}

function buildInstallHref(guildId: string): string {
  const searchParams = new URLSearchParams({
    guildId,
    returnTo: "/boards/new",
  });

  return `/api/discord/install/start?${searchParams.toString()}`;
}

export function DiscordWorkspaceOnboarding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [guilds, setGuilds] = useState<DiscordGuildRecord[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState<string>("");
  const [channels, setChannels] = useState<DiscordChannelRecord[]>([]);
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [guildsLoading, setGuildsLoading] = useState(true);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [requiresDiscordAuth, setRequiresDiscordAuth] = useState(false);
  const [guildError, setGuildError] = useState<string | null>(null);
  const [channelError, setChannelError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [installReadyGuildId, setInstallReadyGuildId] = useState<string>("");
  const flowError = formatFlowError(searchParams.get("error"));
  const flowErrorDetail = searchParams.get("error_detail");
  const selectedGuildFromQuery = searchParams.get("guildId") ?? "";
  const installedGuildIdFromQuery = searchParams.get("installedGuildId") ?? "";
  const installSucceeded = searchParams.get("install") === "success";

  const selectedGuild = useMemo(
    () => guilds.find((guild) => guild.externalGuildId === selectedGuildId) ?? null,
    [guilds, selectedGuildId]
  );
  const installTargetHref = selectedGuild ? buildInstallHref(selectedGuild.externalGuildId) : "#";
  const canLoadChannels = Boolean(
    selectedGuildId && installReadyGuildId && installReadyGuildId === selectedGuildId
  );

  useEffect(() => {
    if (installSucceeded && installedGuildIdFromQuery) {
      setInstallReadyGuildId(installedGuildIdFromQuery);
    }
  }, [installSucceeded, installedGuildIdFromQuery]);

  const loadGuilds = useCallback(async () => {
    setGuildsLoading(true);
    setGuildError(null);
    setRequiresDiscordAuth(false);

    try {
      const response = await fetch("/api/discord/guilds", {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as GuildsResponse | null;

      if (response.status === 401) {
        setRequiresDiscordAuth(true);
        setGuilds([]);
        setSelectedGuildId("");
        return;
      }

      if (!response.ok) {
        throw new Error(
          payload?.error ?? "Failed to load Discord servers for onboarding."
        );
      }

      const nextGuilds = payload?.guilds ?? [];
      setGuilds(nextGuilds);
      setSelectedGuildId((current) => {
        if (current && nextGuilds.some((guild) => guild.externalGuildId === current)) {
          return current;
        }

        if (
          selectedGuildFromQuery &&
          nextGuilds.some((guild) => guild.externalGuildId === selectedGuildFromQuery)
        ) {
          return selectedGuildFromQuery;
        }

        return nextGuilds[0]?.externalGuildId ?? "";
      });
    } catch (error) {
      setGuildError(
        error instanceof Error
          ? error.message
          : "Failed to load Discord servers for onboarding."
      );
    } finally {
      setGuildsLoading(false);
    }
  }, [selectedGuildFromQuery]);

  useEffect(() => {
    void loadGuilds();
  }, [loadGuilds]);

  useEffect(() => {
    async function loadChannels(guildId: string) {
      setChannelsLoading(true);
      setChannelError(null);
      setChannels([]);
      setSelectedChannelIds([]);

      try {
        const response = await fetch(`/api/discord/guilds/${guildId}/channels`, {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as ChannelsResponse | null;

        if (!response.ok) {
          throw new Error(
            payload?.error ?? "Failed to load Discord channels for the selected server."
          );
        }

        const nextChannels = payload?.channels ?? [];
        setChannels(nextChannels);
        setSelectedChannelIds(nextChannels.map((channel) => channel.externalChannelId));
      } catch (error) {
        setChannelError(
          error instanceof Error
            ? error.message
            : "Failed to load Discord channels for the selected server."
        );
      } finally {
        setChannelsLoading(false);
      }
    }

    if (!selectedGuildId || !canLoadChannels) {
      setChannels([]);
      setSelectedChannelIds([]);
      setChannelsLoading(false);
      return;
    }

    void loadChannels(selectedGuildId);
  }, [selectedGuildId, canLoadChannels]);

  function toggleChannel(channelId: string) {
    setSelectedChannelIds((current) =>
      current.includes(channelId)
        ? current.filter((entry) => entry !== channelId)
        : [...current, channelId]
    );
  }

  async function handleCreateWorkspace() {
    if (!selectedGuild || !selectedChannelIds.length) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/workspaces/onboard", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guildId: selectedGuild.externalGuildId,
          channelIds: selectedChannelIds,
        }),
      });
      const payload = (await response.json().catch(() => null)) as OnboardResponse | null;

      if (!response.ok || !payload?.boardId) {
        throw new Error(
          payload?.error ??
            "Failed to create the Discord workspace and start history sync."
        );
      }

      router.push(`/boards/${payload.boardId}`);
      router.refresh();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Failed to create the Discord workspace."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow="Workspace Setup"
        title="Add a Discord workspace"
        description="Connect Discord, choose a server, install AlterMind into that server, then pick the channels the bot can read before creating the workspace."
        actions={
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => void loadGuilds()}
              disabled={guildsLoading || submitting}
            >
              {guildsLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Refresh Discord
            </Button>
            <Button asChild className="rounded-xl">
              <a href={oauthStartHref}>Connect Discord</a>
            </Button>
          </div>
        }
      />

      {flowError ? (
        <Card className="rounded-[28px] border-amber-200 bg-amber-50/85 p-5 text-sm text-amber-900">
          <div className="space-y-2">
            <p>{flowError}</p>
            {flowErrorDetail ? (
              <p className="break-words text-xs leading-5 text-amber-800/90">
                {flowErrorDetail}
              </p>
            ) : null}
          </div>
        </Card>
      ) : null}

      {installSucceeded && selectedGuildFromQuery ? (
        <Card className="rounded-[28px] border-emerald-200 bg-emerald-50/85 p-5 text-sm text-emerald-900">
          AlterMind was authorized for the selected Discord server. Continue with channel selection below.
        </Card>
      ) : null}

      {requiresDiscordAuth ? (
        <EmptyState
          title="Connect Discord to continue"
          description="Onboarding needs a Discord user session so AlterMind can show the servers your account can access before creating a workspace."
          action={
            <Button asChild className="rounded-xl">
              <a href={oauthStartHref}>Sign in with Discord</a>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.2fr)]">
          <Card className="rounded-[28px] p-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400">
                  Step 1
                </p>
                <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                  Choose a Discord server
                </h2>
                <p className="text-sm leading-6 text-slate-500">
                  AlterMind first connects your Discord account, then guides you through installing the bot into the selected server before channels become available.
                </p>
              </div>

              {guildError ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/85 px-4 py-3 text-sm text-rose-700">
                  {guildError}
                </div>
              ) : null}

              {guildsLoading ? (
                <div className="flex min-h-60 items-center justify-center rounded-[24px] border border-slate-200 bg-slate-50/80 text-sm text-slate-500">
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Loading Discord servers...
                </div>
              ) : guilds.length ? (
                <div className="space-y-3">
                  {guilds.map((guild) => {
                    const active = guild.externalGuildId === selectedGuildId;

                    return (
                      <button
                        key={guild.externalGuildId}
                        type="button"
                        onClick={() => {
                          setSelectedGuildId(guild.externalGuildId);
                          setSubmitError(null);
                          setChannelError(null);
                        }}
                        className={`flex w-full items-center gap-4 rounded-[24px] border px-4 py-4 text-left transition ${
                          active
                            ? "border-slate-950 bg-slate-950 text-white shadow-lg shadow-slate-950/10"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div
                          className={`flex size-12 items-center justify-center rounded-2xl text-sm font-semibold ${
                            active ? "bg-white/15 text-white" : "bg-slate-950 text-white"
                          }`}
                        >
                          {guild.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={guild.iconUrl}
                              alt=""
                              className="size-12 rounded-2xl object-cover"
                            />
                          ) : (
                            buildGuildIconFallback(guild.name)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-semibold ${active ? "text-white" : "text-slate-950"}`}>
                            {guild.name}
                          </p>
                          <p className={`truncate text-xs ${active ? "text-slate-200" : "text-slate-400"}`}>
                            Server ID {guild.externalGuildId}
                          </p>
                        </div>
                        {guild.owner ? (
                          <Badge className={active ? "border-white/15 bg-white/10 text-white" : "border-slate-200 bg-slate-100 text-slate-600"}>
                            Owner
                          </Badge>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No Discord servers available"
                  description="The connected Discord account did not return any eligible servers for onboarding."
                  action={
                    <Button asChild className="rounded-xl">
                      <a href={oauthStartHref}>Reconnect Discord</a>
                    </Button>
                  }
                />
              )}
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-[28px] p-6">
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400">
                    Step 2
                  </p>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                    Install AlterMind into the selected server
                  </h2>
                  <p className="text-sm leading-6 text-slate-500">
                    The bot needs server-level access before AlterMind can read channel history. This install step is tied to the selected server so the user does not have to pre-install anything manually.
                  </p>
                </div>

                {selectedGuild ? (
                  <div className="rounded-[24px] border border-slate-200/80 bg-slate-50/80 px-4 py-4">
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 size-4 text-sky-600" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-950">{selectedGuild.name}</p>
                        <p className="text-sm leading-6 text-slate-500">
                          Install AlterMind into this specific server with the minimum permissions needed for channel visibility and message-history sync.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-32 items-center justify-center rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center text-sm leading-6 text-slate-500">
                    Select a Discord server first to continue into the install step.
                  </div>
                )}

                {selectedGuild ? (
                  <div className="flex flex-wrap gap-2">
                    <Button asChild className="rounded-xl">
                      <a href={installTargetHref}>Install in {selectedGuild.name}</a>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() => setInstallReadyGuildId(selectedGuild.externalGuildId)}
                    >
                      Already installed? Continue
                    </Button>
                  </div>
                ) : null}
              </div>
            </Card>

            <Card className="rounded-[28px] p-6">
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400">
                    Step 3
                  </p>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                    Select channels to ingest
                  </h2>
                  <p className="text-sm leading-6 text-slate-500">
                    After install, AlterMind loads the bot-readable text channels for the selected server so they can be persisted and fed into the existing backfill flow.
                  </p>
                </div>

                {selectedGuild ? (
                  <div className="rounded-[24px] border border-slate-200/80 bg-slate-50/80 px-4 py-4">
                    <div className="flex items-start gap-3">
                      <Waypoints className="mt-0.5 size-4 text-sky-600" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-950">{selectedGuild.name}</p>
                        <p className="text-sm leading-6 text-slate-500">
                          Choose one or more text channels the bot can read. The onboarding flow will create the workspace, mark the selected channels active, and start the full-history backfill immediately.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}

                {!canLoadChannels && selectedGuild ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/85 px-4 py-3 text-sm text-amber-900">
                    Install AlterMind into this server first, or use the continue button if it is already installed.
                  </div>
                ) : null}

                {channelError ? (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/85 px-4 py-3 text-sm text-rose-700">
                    {channelError}
                  </div>
                ) : null}

                {selectedGuildId && channelsLoading ? (
                  <div className="flex min-h-60 items-center justify-center rounded-[24px] border border-slate-200 bg-slate-50/80 text-sm text-slate-500">
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Loading bot-readable channels...
                  </div>
                ) : selectedGuildId && canLoadChannels && channels.length ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="border-sky-200 bg-sky-50 text-sky-700">
                        {selectedChannelIds.length} selected
                      </Badge>
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setSelectedChannelIds(channels.map((channel) => channel.externalChannelId))}
                        disabled={submitting}
                      >
                        Select all
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setSelectedChannelIds([])}
                        disabled={submitting}
                      >
                        Clear
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {channels.map((channel) => {
                        const checked = selectedChannelIds.includes(channel.externalChannelId);

                        return (
                          <label
                            key={channel.externalChannelId}
                            className={`flex cursor-pointer items-start gap-4 rounded-[24px] border px-4 py-4 transition ${
                              checked
                                ? "border-sky-300 bg-sky-50/70"
                                : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="mt-1 size-4 rounded border-slate-300 text-slate-950 focus:ring-sky-200"
                              checked={checked}
                              onChange={() => toggleChannel(channel.externalChannelId)}
                              disabled={submitting}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-semibold text-slate-950">
                                  #{channel.name}
                                </p>
                                {checked ? (
                                  <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
                                    Selected
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="mt-1 text-sm leading-6 text-slate-500">
                                {channel.purpose || "No Discord topic is set for this channel yet."}
                              </p>
                              <p className="mt-2 text-xs text-slate-400">
                                Channel ID {channel.externalChannelId}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </>
                ) : selectedGuildId && canLoadChannels ? (
                  <EmptyState
                    title="No readable channels found"
                    description="The bot could not find any supported text channels in this server. Confirm the install completed and the bot can view channel history."
                    action={
                      <div className="flex items-center gap-2 text-sm text-amber-700">
                        <ShieldAlert className="size-4" />
                        Check bot install and channel permissions.
                      </div>
                    }
                  />
                ) : (
                  <div className="flex min-h-60 items-center justify-center rounded-[24px] border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center text-sm leading-6 text-slate-500">
                    Complete the guild install step to unlock channel selection.
                  </div>
                )}

                {submitError ? (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/85 px-4 py-3 text-sm text-rose-700">
                    {submitError}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-slate-200/80 bg-white px-4 py-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-950">
                      Create workspace and sync history
                    </p>
                    <p className="text-sm text-slate-500">
                      Selected channels will be persisted to the workspace and fed into the existing full-history sync pipeline.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" className="rounded-xl">
                      <Link href="/boards">Cancel</Link>
                    </Button>
                    <Button
                      type="button"
                      className="rounded-xl"
                      onClick={() => void handleCreateWorkspace()}
                      disabled={
                        submitting || !selectedGuild || !canLoadChannels || selectedChannelIds.length === 0
                      }
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Creating workspace...
                        </>
                      ) : (
                        <>
                          <Check className="size-4" />
                          Create workspace
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}



