import Link from "next/link";
import { DownloadCloud, Hash, Play, Settings2, Users } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

interface BoardHeaderProps {
  boardId: string;
  title: string;
  description: string;
}

const boardEyebrows: Record<string, string> = {
  "ai-encode-hackathon": "Hackathon Board",
  "seg-group-project": "Project Board",
  "data-science-coursework": "Coursework Board",
};

export function BoardHeader({ boardId, title, description }: BoardHeaderProps) {
  const eyebrow = boardEyebrows[boardId] ?? "Board";

  return (
    <PageHeader
      eyebrow={eyebrow}
      title={title}
      description={description}
      actions={
        <div className="flex w-full flex-wrap justify-end gap-3 lg:w-auto">
          <Button asChild variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
            <Link href={`/boards/${boardId}/context`}>
              <Settings2 className="size-4" />
              Add Context
            </Link>
          </Button>
          <Button variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
            <Users className="size-4" />
            Add People
          </Button>
          <Button variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
            <Hash className="size-4" />
            Manage Channels
          </Button>
          <Button variant="outline" className="rounded-xl border-slate-200 bg-white/70 px-4">
            <DownloadCloud className="size-4" />
            Fetch Messages
          </Button>
          <Button className="rounded-xl border border-slate-950 bg-slate-950 px-4 text-white hover:bg-slate-950">
            <Play className="size-4" />
            Analyze
          </Button>
        </div>
      }
    />
  );
}
