"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  LockKeyhole,
  Save,
  Settings2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import {
  normalizeBoardPermissionPolicy,
  resolveBoardPermissionRuntime,
  type BoardPermissionPolicy,
} from "@/lib/boards/permission-policy";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Board, BoardContext } from "@/lib/types";

interface ContextFormProps {
  board: Board;
}

interface PermissionItemDefinition {
  key: string;
  label: string;
  description: string;
}

const channelPermissionItems: PermissionItemDefinition[] = [
  {
    key: "canReadMessages",
    label: "Read channel messages",
    description: "Allow the agent to read current channel messages for this board.",
  },
  {
    key: "canAccessHistory",
    label: "Access channel history",
    description: "Allow the agent to use older channel history when building context.",
  },
  {
    key: "canDraftMessages",
    label: "Draft channel messages",
    description: "Allow the agent to prepare Slack/Discord replies without posting them.",
  },
  {
    key: "canSendMessages",
    label: "Send channel messages directly",
    description: "Allow the agent to post updates like meeting links back into the connected channel.",
  },
];

const productivityPermissionItems: PermissionItemDefinition[] = [
  {
    key: "canCreateCalendarEvents",
    label: "Create calendar events",
    description: "Allow the agent to create Google Calendar events for this board's meeting workflows.",
  },
  {
    key: "canDraftEmails",
    label: "Draft emails",
    description: "Allow the agent to create email drafts for agendas and follow-ups.",
  },
  {
    key: "canSendEmails",
    label: "Send emails",
    description: "Allow the agent to actually send emails after approval instead of stopping at draft.",
  },
  {
    key: "canCreateMeetingRequests",
    label: "Create meeting requests",
    description: "Allow the agent to turn board context into meeting proposals and scheduling flows.",
  },
];

const agentPermissionItems: PermissionItemDefinition[] = [
  {
    key: "canUseExternalTools",
    label: "Allow external tools",
    description: "Allow the agent to use connected tools like Civic-backed Google apps for this board.",
  },
  {
    key: "canExecuteActionsDirectly",
    label: "Allow direct execution",
    description: "Allow the agent to run approved external actions instead of stopping at suggestions.",
  },
  {
    key: "suggestOnlyMode",
    label: "Suggest only mode",
    description: "Keep the agent in a proposal-only mode even when other capabilities are configured.",
  },
];

function getContextQuality(projectOverview: string) {
  const trimmed = projectOverview.trim();
  const detailSignals = ["approval", "task", "deadline", "meeting", "slack", "project", "context"];
  const matchedSignals = detailSignals.filter((signal) =>
    trimmed.toLowerCase().includes(signal)
  ).length;

  if (trimmed.length >= 140 && matchedSignals >= 3) {
    return {
      label: "Strong",
      badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
      hint: "This gives AI enough grounding to interpret work signals with more confidence.",
    };
  }

  return {
    label: "Weak",
    badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
    hint: "Add team context, workflow expectations, and approval rules to make this more useful.",
  };
}

function PermissionToggleCard({
  label,
  description,
  enabled,
  disabled,
  overridden,
  onToggle,
}: {
  label: string;
  description: string;
  enabled: boolean;
  disabled?: boolean;
  overridden?: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`rounded-2xl border px-4 py-4 transition ${
        enabled ? "border-sky-200 bg-sky-50/70" : "border-slate-200 bg-white"
      } ${disabled ? "opacity-70" : ""}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-slate-950">{label}</p>
            {overridden ? (
              <Badge className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] text-amber-700">
                Overridden by suggest-only
              </Badge>
            ) : null}
          </div>
          <p className="text-sm leading-6 text-slate-500">{description}</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-pressed={enabled}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition ${
            enabled ? "border-sky-500 bg-sky-500" : "border-slate-300 bg-slate-200"
          } ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
        >
          <span
            className={`inline-block size-5 rounded-full bg-white shadow transition ${
              enabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

function PermissionGroup({
  title,
  helper,
  children,
}: {
  title: string;
  helper: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4 rounded-[24px] border border-slate-200/80 bg-white/85 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="space-y-1.5">
        <h3 className="text-base font-semibold text-slate-950">{title}</h3>
        <p className="text-sm leading-6 text-slate-500">{helper}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </div>
  );
}

function UnderstandingPanel({
  summary,
  updatedAt,
  saving,
}: {
  summary: string | null;
  updatedAt: string | null;
  saving: boolean;
}) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(248,250,252,0.92),rgba(255,255,255,0.98))] px-5 py-5 transition-all duration-200">
      {saving ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-900">Saving context and generating understanding...</p>
          <p className="text-sm leading-6 text-slate-500">
            Altermind is updating the saved board model for this board.
          </p>
        </div>
      ) : summary ? (
        <div className="space-y-4 text-[15px] leading-7 text-slate-600">
          <ReactMarkdown
            components={{
              h2: ({ children }) => (
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-950 first:mt-0">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500 first:mt-0">
                  {children}
                </h3>
              ),
              p: ({ children }) => <p className="text-[15px] leading-7 text-slate-600">{children}</p>,
              ul: ({ children }) => <ul className="space-y-2 pl-5 text-[15px] leading-7 text-slate-600">{children}</ul>,
              li: ({ children }) => <li className="marker:text-slate-400">{children}</li>,
            }}
          >
            {summary}
          </ReactMarkdown>
          {updatedAt ? (
            <p className="border-t border-slate-200 pt-3 text-xs uppercase tracking-[0.18em] text-slate-400">
              Updated {new Date(updatedAt).toLocaleString()}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-900">No saved board understanding yet</p>
          <p className="text-sm leading-6 text-slate-500">
            Save a board context and Altermind will generate a concise operating summary for this board.
          </p>
          <ul className="space-y-2 pl-5 text-sm leading-6 text-slate-500">
            <li>What kind of team or project this board supports</li>
            <li>What signals AI should pay attention to</li>
            <li>What should stay approval-sensitive</li>
          </ul>
        </div>
      )}
    </div>
  );
}

export function ContextForm({ board }: ContextFormProps) {
  const router = useRouter();
  const [context, setContext] = useState<BoardContext>({
    ...board.context,
    permissionPolicy: normalizeBoardPermissionPolicy(board.context.permissionPolicy),
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const quality = useMemo(() => getContextQuality(context.projectOverview), [context.projectOverview]);
  const permissionPolicy = normalizeBoardPermissionPolicy(context.permissionPolicy);
  const permissionRuntime = useMemo(
    () =>
      resolveBoardPermissionRuntime({
        policy: permissionPolicy,
        globalMcpUrl: board.context.permissionRuntime?.hasGlobalMcpUrl
          ? board.context.permissionRuntime?.effectiveMcpUrl ?? null
          : null,
        hasCivicToken: board.context.permissionRuntime?.hasCivicToken ?? false,
      }),
    [board.context.permissionRuntime, permissionPolicy]
  );
  const directExecutionOverridden = permissionPolicy.agentPermissions.suggestOnlyMode;

  const setPermissionPolicy = (nextPolicy: BoardPermissionPolicy) => {
    setContext((current) => ({
      ...current,
      permissionPolicy: nextPolicy,
    }));
  };

  const toggleChannelPermission = (
    key: keyof BoardPermissionPolicy["channelPermissions"]
  ) => {
    setPermissionPolicy({
      ...permissionPolicy,
      channelPermissions: {
        ...permissionPolicy.channelPermissions,
        [key]: !permissionPolicy.channelPermissions[key],
      },
    });
  };

  const toggleProductivityPermission = (
    key: keyof BoardPermissionPolicy["productivityPermissions"]
  ) => {
    setPermissionPolicy({
      ...permissionPolicy,
      productivityPermissions: {
        ...permissionPolicy.productivityPermissions,
        [key]: !permissionPolicy.productivityPermissions[key],
      },
    });
  };

  const toggleAgentPermission = (
    key: keyof BoardPermissionPolicy["agentPermissions"]
  ) => {
    const nextValue = !permissionPolicy.agentPermissions[key];
    const nextAgentPermissions = {
      ...permissionPolicy.agentPermissions,
      [key]: nextValue,
    };

    if (key === "canExecuteActionsDirectly" && nextValue) {
      nextAgentPermissions.suggestOnlyMode = false;
      nextAgentPermissions.canUseExternalTools = true;
    }

    if (key === "canUseExternalTools" && !nextValue) {
      nextAgentPermissions.canExecuteActionsDirectly = false;
    }

    if (key === "suggestOnlyMode") {
      if (nextValue) {
        nextAgentPermissions.canExecuteActionsDirectly = false;
      } else {
        nextAgentPermissions.canUseExternalTools = true;
        nextAgentPermissions.canExecuteActionsDirectly = true;
      }
    }

    setPermissionPolicy({
      ...permissionPolicy,
      agentPermissions: nextAgentPermissions,
    });
  };

  const saveContext = async () => {
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const response = await fetch(`/api/workspaces/${board.id}/context`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectOverview: context.projectOverview,
          sensitivity: context.aiBehavior.sensitivity,
          autoGroupRelatedDiscussion: context.aiBehavior.autoGroupRelatedDiscussion,
          suggestActionsAutomatically: context.aiBehavior.suggestActionsAutomatically,
          permissionPolicy,
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        projectOverview?: string;
        contextSummary?: string | null;
        contextSummaryUpdatedAt?: string | null;
        summaryWarning?: string | null;
        permissionPolicy?: BoardPermissionPolicy;
        permissionRuntime?: BoardContext["permissionRuntime"];
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to save board context.");
      }

      setContext((current) => ({
        ...current,
        projectOverview:
          typeof payload.projectOverview === "string"
            ? payload.projectOverview
            : current.projectOverview,
        contextSummary:
          Object.prototype.hasOwnProperty.call(payload, "contextSummary")
            ? payload.contextSummary ?? null
            : current.contextSummary,
        contextSummaryUpdatedAt:
          Object.prototype.hasOwnProperty.call(payload, "contextSummaryUpdatedAt")
            ? payload.contextSummaryUpdatedAt ?? null
            : current.contextSummaryUpdatedAt,
        permissionPolicy: payload.permissionPolicy ?? permissionPolicy,
        permissionRuntime: payload.permissionRuntime ?? current.permissionRuntime,
      }));
      setSaveMessage(
        payload.summaryWarning
          ? payload.summaryWarning
          : context.projectOverview.trim()
            ? "Context and AI understanding saved."
            : "Context cleared for this board."
      );
      router.refresh();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Failed to save board context.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow="Board Context"
        title={`${board.name} context`}
        description="Define the context and board-scoped permissions the agent should use before it reads, drafts, or executes anything for this board."
        className="border-slate-200/70 bg-white/72"
        actions={
          <>
            <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/80 px-4">
              <Link href={`/boards/${board.id}`}>
                <ArrowLeft className="size-4" />
                Back to board
              </Link>
            </Button>
            <Button className="rounded-xl px-4" onClick={saveContext} disabled={saving}>
              <Save className="size-4" />
              {saving ? "Saving..." : "Save Context"}
            </Button>
          </>
        }
      />

      <div className="mx-auto w-full max-w-6xl space-y-6">
        {saveMessage ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {saveMessage}
          </div>
        ) : null}
        {saveError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {saveError}
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className="rounded-[28px] border border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.88),rgba(248,250,252,0.9))] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_16px_40px_rgba(15,23,42,0.04)] sm:p-7">
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
                  <Sparkles className="size-3.5" />
                  AI Context
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-950">AI Context</h2>
                  <p className="max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">
                    Describe the project context that AI should use when interpreting board activity.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <Textarea
                  className="min-h-[320px] rounded-[24px] border-slate-200 bg-white px-5 py-4 text-base leading-7 shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-slate-300 focus:ring-sky-100"
                  value={context.projectOverview}
                  onChange={(event) =>
                    setContext((current) => ({
                      ...current,
                      projectOverview: event.target.value,
                    }))
                  }
                  placeholder="e.g. We are a hackathon team using Slack to coordinate project work. AI should identify actionable tasks, meeting requests, and deadlines from our conversations, but execution stays scoped to the permissions allowed on this board."
                />

                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${quality.badgeClassName}`}>
                      {quality.label}
                    </span>
                    <p className="text-sm text-slate-600">Context quality</p>
                  </div>
                  <p className="max-w-md text-sm leading-6 text-slate-500">{quality.hint}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200/70 bg-white/78 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_16px_40px_rgba(15,23,42,0.04)] sm:p-7">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
                  Saved board intelligence
                </p>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-950">AI Understanding</h2>
                </div>
              </div>

              <UnderstandingPanel
                summary={context.contextSummary}
                updatedAt={context.contextSummaryUpdatedAt}
                saving={saving}
              />
            </div>
          </section>
        </div>

        <Card className="border-slate-200/80 bg-white/88">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
                  <Settings2 className="size-3.5" />
                  Board-scoped permissions
                </div>
                <CardTitle className="text-lg">Permissions</CardTitle>
                <CardDescription>
                  These settings only apply to <span className="font-medium text-slate-700">{board.name}</span>. Different boards can grant the agent different powers.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700">
                  Provider: Civic MCP
                </Badge>
                {permissionRuntime.isConfigured ? (
                  <Badge className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
                    MCP configured
                  </Badge>
                ) : (
                  <Badge className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-700">
                    MCP URL missing
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {!permissionRuntime.isConfigured ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                  <div className="space-y-2">
                    <p className="font-medium">Civic MCP is not configured for this board yet.</p>
                    <p className="leading-6">
                      Set a global <code className="rounded bg-white/80 px-1 py-0.5">CIVIC_MCP_URL</code> or provide a board-specific override below. Execution-focused permissions can still be saved now, but they will stay effectively blocked until Civic MCP is available.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-900">Board Civic MCP URL override</label>
                <Input
                  value={permissionPolicy.mcpUrl ?? ""}
                  onChange={(event) =>
                    setPermissionPolicy({
                      ...permissionPolicy,
                      mcpUrl: event.target.value.trim() ? event.target.value : null,
                    })
                  }
                  placeholder={board.context.permissionRuntime?.effectiveMcpUrl ?? "https://app.civic.com/hub/mcp?..."}
                />
                <p className="text-sm leading-6 text-slate-500">
                  Leave this blank to use the global <code className="rounded bg-slate-100 px-1 py-0.5">CIVIC_MCP_URL</code>. Use an override only when this board should talk to a different Civic toolkit/profile.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-4 text-sm text-slate-600">
                <div className="flex items-center gap-2 text-slate-900">
                  <LockKeyhole className="size-4" />
                  <p className="font-medium">Effective board policy runtime</p>
                </div>
                <dl className="mt-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <dt>MCP URL</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {permissionRuntime.effectiveMcpUrl ? "Configured" : "Missing"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Source</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {permissionRuntime.usingBoardOverride ? "Board override" : permissionRuntime.hasGlobalMcpUrl ? "Global default" : "Not configured"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Civic token</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {permissionRuntime.hasCivicToken ? "Present" : "Missing"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <PermissionGroup
              title="Channel Actions"
              helper="Control whether the agent can read, draft, or send channel-side updates for this specific board."
            >
              {channelPermissionItems.map((item) => (
                <PermissionToggleCard
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  enabled={permissionPolicy.channelPermissions[item.key as keyof BoardPermissionPolicy["channelPermissions"]]}
                  overridden={directExecutionOverridden && item.key === "canSendMessages"}
                  onToggle={() =>
                    toggleChannelPermission(
                      item.key as keyof BoardPermissionPolicy["channelPermissions"]
                    )
                  }
                />
              ))}
            </PermissionGroup>

            <PermissionGroup
              title="Productivity Actions"
              helper="Control whether the agent can create events or email outputs for this board context."
            >
              {productivityPermissionItems.map((item) => (
                <PermissionToggleCard
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  enabled={permissionPolicy.productivityPermissions[item.key as keyof BoardPermissionPolicy["productivityPermissions"]]}
                  overridden={directExecutionOverridden && item.key !== "canCreateMeetingRequests"}
                  onToggle={() =>
                    toggleProductivityPermission(
                      item.key as keyof BoardPermissionPolicy["productivityPermissions"]
                    )
                  }
                />
              ))}
            </PermissionGroup>

            <PermissionGroup
              title="Agent Execution Mode"
              helper="Control whether the agent is allowed to use Civic-backed tools or stay in a suggestion-only review flow."
            >
              {agentPermissionItems.map((item) => (
                <PermissionToggleCard
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  enabled={permissionPolicy.agentPermissions[item.key as keyof BoardPermissionPolicy["agentPermissions"]]}
                  onToggle={() =>
                    toggleAgentPermission(
                      item.key as keyof BoardPermissionPolicy["agentPermissions"]
                    )
                  }
                />
              ))}
            </PermissionGroup>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-4 text-sm text-slate-600">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <p className="font-medium text-slate-900">How this policy is interpreted</p>
                  <ul className="space-y-2 leading-6 text-slate-500">
                    <li>Suggest-only mode overrides direct execution even if send/create toggles are enabled.</li>
                    <li>If channel send is off but channel draft is on, the agent can prepare content without posting it.</li>
                    <li>These rules are enforced per board so different channels can have different AI powers.</li>
                  </ul>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right text-sm text-slate-600">
                  <p className="font-medium text-slate-900">Current effective mode</p>
                  <p className="mt-2">
                    {permissionPolicy.agentPermissions.suggestOnlyMode
                      ? "Suggest only"
                      : permissionPolicy.agentPermissions.canExecuteActionsDirectly
                        ? "Direct execution enabled"
                        : "Execution restricted"}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 bg-white/88">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
            <div className="space-y-1 text-sm text-slate-600">
              <p className="font-medium text-slate-900">Need the Civic MCP URL for this board?</p>
              <p>
                Configure <code className="rounded bg-slate-100 px-1 py-0.5">CIVIC_MCP_URL</code> globally or paste a board-specific override above.
              </p>
            </div>
            {permissionRuntime.effectiveMcpUrl ? (
              <a
                href={permissionRuntime.effectiveMcpUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
              >
                Open Civic MCP
                <ExternalLink className="size-4" />
              </a>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-200 px-4 py-2 text-sm text-slate-500">
                <CheckCircle2 className="size-4" />
                Add a URL to enable Civic-backed execution checks
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

