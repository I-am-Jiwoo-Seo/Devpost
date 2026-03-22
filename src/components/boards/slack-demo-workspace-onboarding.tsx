"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, MessagesSquare, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface SlackDemoWorkspaceOnboardingProps {
  teamId: string | null;
  channelId: string | null;
}

interface OnboardResponse {
  boardId?: string;
  error?: string;
}

export function SlackDemoWorkspaceOnboarding({
  teamId,
  channelId,
}: SlackDemoWorkspaceOnboardingProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleCreateWorkspace() {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/workspaces/onboard-slack-demo", {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as OnboardResponse | null;

      if (!response.ok || !payload?.boardId) {
        throw new Error(payload?.error ?? "Failed to create the Slack demo workspace.");
      }

      router.push(`/boards/${payload.boardId}`);
      router.refresh();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Failed to create the Slack demo workspace."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow="Workspace Setup"
        title="Add a Slack workspace"
        description="This demo path connects AlterMind to one configured Slack conversation, backfills the full accessible history, and drops you into the existing board flow."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.2fr)]">
        <Card className="rounded-[28px] p-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400">
                Step 1
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                Confirm the demo Slack target
              </h2>
              <p className="text-sm leading-6 text-slate-500">
                The current pivot uses a single configured Slack conversation so the existing
                board, task, and Civic-backed workflow can stay intact while Discord is phased out.
              </p>
            </div>

            <div className="rounded-[24px] border border-slate-200/80 bg-slate-50/80 px-4 py-4">
              <div className="flex items-start gap-3">
                <MessagesSquare className="mt-0.5 size-4 text-sky-600" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-950">
                    Configured Slack conversation
                  </p>
                  <p className="text-sm leading-6 text-slate-500">
                    Team ID {teamId ?? "not configured"} and channel ID {" "}
                    {channelId ?? "not configured"}.
                  </p>
                  <p className="text-sm leading-6 text-slate-500">
                    Set <code>SLACK_BOT_TOKEN</code> in <code>.env.local</code> before creating
                    the workspace.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[24px] border border-slate-200/80 bg-slate-50/80 px-4 py-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-4 text-emerald-600" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-950">
                    Civic remains the workflow identity
                  </p>
                  <p className="text-sm leading-6 text-slate-500">
                    Slack is only replacing the message source in this step. Civic-backed task
                    review, execute, and dismiss flows remain unchanged.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="rounded-[28px] p-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-slate-400">
                Step 2
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                Create the workspace and sync history
              </h2>
              <p className="text-sm leading-6 text-slate-500">
                AlterMind will create or refresh one workspace, mark the configured Slack
                conversation active, and backfill the full accessible conversation history into the
                existing message pipeline.
              </p>
            </div>

            {submitError ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/85 px-4 py-3 text-sm text-rose-700">
                {submitError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-slate-200/80 bg-white px-4 py-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-950">
                  Run the Slack demo onboarding
                </p>
                <p className="text-sm text-slate-500">
                  The existing DB-first board flow will open automatically after the workspace is
                  ready.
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
                  disabled={submitting || !teamId || !channelId}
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
  );
}
