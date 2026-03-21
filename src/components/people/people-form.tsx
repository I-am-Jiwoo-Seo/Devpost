"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Board, TeamMember } from "@/lib/types";

interface PeopleFormProps {
  board: Board;
}

export function PeopleForm({ board }: PeopleFormProps) {
  const [teamRoles, setTeamRoles] = useState(board.context.teamRoles);
  const [saving, setSaving] = useState(false);

  const savePeople = () => {
    setSaving(true);
    window.setTimeout(() => setSaving(false), 1000);
  };

  const updateTeamMember = (memberId: string, field: keyof TeamMember, value: string) => {
    setTeamRoles((current) =>
      current.map((member) =>
        member.id === memberId
          ? {
              ...member,
              [field]: value,
            }
          : member
      )
    );
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        eyebrow="Board People"
        title={`${board.name} people`}
        description="Manage the team roles that inform owner suggestions and execution context for this board."
        actions={
          <>
            <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/80 px-4">
              <Link href={`/boards/${board.id}`}>
                <ArrowLeft className="size-4" />
                Back to board
              </Link>
            </Button>
            <Button className="rounded-xl px-4" onClick={savePeople}>
              <Save className="size-4" />
              {saving ? "Saving..." : "Save People"}
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-4xl space-y-5">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-slate-950">Team Roles</h2>
          <p className="max-w-2xl text-sm leading-7 text-slate-500">
            Capture who owns delivery, review, and execution so suggested owners stay sensible.
          </p>
        </div>
        <div className="space-y-4">
          {teamRoles.map((member) => (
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
      </div>
    </div>
  );
}
