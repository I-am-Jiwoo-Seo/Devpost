"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Compass, FolderKanban, Layers3 } from "lucide-react";

import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  currentBoard?: {
    id: string;
    name: string;
  };
}

const navBase = [
  {
    href: "/boards",
    label: "Boards",
    icon: FolderKanban,
  },
];

export function AppShell({ children, currentBoard }: AppShellProps) {
  const pathname = usePathname();
  const contextualItems = currentBoard
    ? [
        {
          href: `/boards/${currentBoard.id}`,
          label: "Current Board",
          icon: Layers3,
        },
        {
          href: `/boards/${currentBoard.id}/context`,
          label: "Context",
          icon: Compass,
        },
      ]
    : [];

  const navItems = [...navBase, ...contextualItems];

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(125,163,255,0.14),_transparent_34%),linear-gradient(180deg,_rgba(248,250,252,0.96),_rgba(241,245,249,0.9))]">
      <div className="mx-auto flex min-h-screen max-w-[1600px] gap-6 px-4 py-4 lg:px-6">
        <aside className="hidden w-[268px] shrink-0 flex-col lg:flex">
          <div className="sticky top-4 flex h-[calc(100vh-2rem)] flex-col rounded-[28px] border border-slate-200/80 bg-white/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_50px_rgba(15,23,42,0.06)] backdrop-blur">
            <Link href="/boards" className="flex items-center gap-3 rounded-2xl p-2">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/10">
                <Bot className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-950">Altermind</p>
                <p className="text-xs text-slate-500">AI project operations</p>
              </div>
            </Link>

            <div className="mt-8 space-y-2">
              <p className="px-3 text-[11px] font-medium uppercase tracking-[0.22em] text-slate-400">
                Workspace
              </p>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition",
                      isActive
                        ? "bg-slate-950 text-white shadow-lg shadow-slate-950/10"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                    )}
                  >
                    <Icon className="size-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-auto rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
                Product Note
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Selected channels inform this board. Context improves AI decision
                quality and keeps suggested work grounded in real discussion.
              </p>
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="mb-4 flex items-center justify-between rounded-3xl border border-slate-200/80 bg-white/75 px-4 py-3 shadow-sm backdrop-blur lg:hidden">
            <Link href="/boards" className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Bot className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-950">Altermind</p>
                <p className="text-xs text-slate-500">AI project operations</p>
              </div>
            </Link>
            <Link
              href="/boards"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-600"
            >
              Boards
            </Link>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
