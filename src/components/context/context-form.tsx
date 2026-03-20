"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Board, BoardContext, TeamMember } from "@/lib/types";

interface ContextFormProps {
  board: Board;
}

export function ContextForm({ board }: ContextFormProps) {
  const [context, setContext] = useState<BoardContext>(board.context);
  const [saving, setSaving] = useState(false);

  const saveContext = () => {
    setSaving(true);
    window.setTimeout(() => setSaving(false), 1000);
  };

  const updateTeamMember = (memberId: string, field: keyof TeamMember, value: string) => {
    setContext((current) => ({
      ...current,
      teamRoles: current.teamRoles.map((member) =>
        member.id === memberId
          ? {
              ...member,
              [field]: value,
            }
          : member
      ),
    }));
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        eyebrow="Board Context"
        title={`${board.name} context`}
        description="Define the project overview and team roles so the board stays grounded in the right purpose and people."
        actions={
          <>
            <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/80 px-4">
              <Link href={`/boards/${board.id}`}>
                <ArrowLeft className="size-4" />
                Back to board
              </Link>
            </Button>
            <Button className="rounded-xl px-4" onClick={saveContext}>
              <Save className="size-4" />
              {saving ? "Saving..." : "Save Context"}
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-4xl space-y-10">
        <section className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-950">Project Overview</h2>
            <p className="max-w-2xl text-sm leading-7 text-slate-500">
              Describe what this Discord server is for so reasoning stays anchored to the real project context.
            </p>
          </div>
          <Textarea
            className="min-h-[220px] rounded-xl border-slate-200/90 bg-white/70 shadow-none"
            value={context.projectOverview}
            onChange={(event) =>
              setContext((current) => ({
                ...current,
                projectOverview: event.target.value,
              }))
            }
            placeholder="Describe the purpose of this server, the current delivery phase, and what successful output looks like."
          />
        </section>

        <section className="space-y-5 border-t border-slate-200/80 pt-8">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-950">Team Roles</h2>
            <p className="max-w-2xl text-sm leading-7 text-slate-500">
              Capture who owns delivery, review, and execution so suggested owners stay sensible.
            </p>
          </div>
          <div className="space-y-4">
            {context.teamRoles.map((member) => (
              <div
                key={member.id}
                className="grid gap-3 border-b border-slate-200/80 pb-4 last:border-b-0 last:pb-0 md:grid-cols-[0.9fr_0.8fr_1fr]"
              >
                <Input
                  className="bg-white/70 shadow-none"
                  value={member.name}
                  onChange={(event) => updateTeamMember(member.id, "name", event.target.value)}
                />
                <Input
                  className="bg-white/70 shadow-none"
                  value={member.role}
                  onChange={(event) => updateTeamMember(member.id, "role", event.target.value)}
                />
                <Input
                  className="bg-white/70 shadow-none"
                  value={member.focus}
                  onChange={(event) => updateTeamMember(member.id, "focus", event.target.value)}
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
