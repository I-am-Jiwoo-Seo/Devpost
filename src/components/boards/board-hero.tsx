import Link from "next/link";
import { DownloadCloud, Hash, Play, Settings2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TeamMember } from "@/lib/types";
import { getInitials } from "@/lib/utils";

interface BoardHeroProps {
  boardId: string;
  eyebrow: string;
  title: string;
  description: string;
  members: TeamMember[];
}

const maxVisibleMembers = 5;

export function BoardHero({
  boardId,
  eyebrow,
  title,
  description,
  members,
}: BoardHeroProps) {
  const visibleMembers = members.slice(0, maxVisibleMembers);
  const overflowCount = Math.max(members.length - visibleMembers.length, 0);

  return (
    <section className="relative min-h-[240px] overflow-hidden rounded-[28px] px-8 py-8 shadow-[0_14px_36px_rgba(15,23,42,0.07)] md:px-10 md:py-10">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#f3e8ff_0%,#ead8ff_48%,#f5f3ff_100%)]" />
      <div className="absolute left-[38%] top-[-18%] h-72 w-72 -translate-x-1/2 rounded-full bg-violet-300/28 blur-3xl" />
      <div className="absolute right-[-5%] top-[8%] h-80 w-80 rounded-full bg-fuchsia-300/24 blur-3xl" />
      <div className="absolute bottom-[-18%] left-[-4%] h-72 w-72 rounded-full bg-purple-200/28 blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(255,255,255,0.18),rgba(255,255,255,0.04)_55%,rgba(255,255,255,0.12)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-px bg-white/55" />

      <div className="relative z-10 flex min-h-[240px] flex-col justify-between gap-10">
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-700/70">
            {eyebrow}
          </p>
          <div className="space-y-4">
            <h1 className="max-w-4xl text-4xl font-semibold leading-none tracking-tight text-slate-950 md:text-5xl">
              {title}
            </h1>
            <p className="max-w-2xl text-xl leading-relaxed text-slate-700">
              {description}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              variant="outline"
              className="h-auto rounded-full border border-white/70 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-800 shadow-sm backdrop-blur-md hover:bg-white/80"
            >
              <Link href={`/boards/${boardId}/context`}>
                <Settings2 className="size-4" />
                Add Context
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto rounded-full border border-white/70 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-800 shadow-sm backdrop-blur-md hover:bg-white/80"
            >
              <Users className="size-4" />
              Add People
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto rounded-full border border-white/70 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-800 shadow-sm backdrop-blur-md hover:bg-white/80"
            >
              <Hash className="size-4" />
              Manage Channels
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto rounded-full border border-white/70 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-800 shadow-sm backdrop-blur-md hover:bg-white/80"
            >
              <DownloadCloud className="size-4" />
              Fetch Messages
            </Button>
            <Button
              type="button"
              className="h-auto rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white shadow-md hover:bg-slate-900"
            >
              <Play className="size-4" />
              Analyze
            </Button>
          </div>

          <div className="flex items-center gap-3 xl:justify-end">
            <div className="flex -space-x-3">
              {visibleMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex size-11 items-center justify-center rounded-full border-2 border-white/80 bg-white/88 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-sm"
                  title={member.name}
                >
                  {member.avatarFallback || getInitials(member.name)}
                </div>
              ))}
              {overflowCount ? (
                <div className="flex size-11 items-center justify-center rounded-full border-2 border-white/80 bg-slate-900 text-sm font-semibold text-white shadow-sm">
                  +{overflowCount}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
