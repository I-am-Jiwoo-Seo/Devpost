"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Compass, FolderKanban, Layers3 } from "lucide-react";

import { CivicSessionButton } from "@/components/auth/civic-session-button";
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
    <div className="min-h-screen">
      <aside className="fixed left-0 top-0 hidden h-screen w-[268px] overflow-y-auto border-r border-slate-200/60 bg-white/58 p-5 backdrop-blur lg:flex lg:flex-col">
        <Link href="/boards" className="flex items-center gap-3 rounded-2xl p-2">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/10">
            <Bot className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-950">Altermind</p>
            <p className="text-xs text-slate-500">AI project operations</p>
          </div>
        </Link>

        <div className="mt-6 px-2">
          <CivicSessionButton />
        </div>

        <div className="mt-8 space-y-2">
          <p className="px-3 text-[11px] font-medium uppercase tracking-[0.22em] text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition",
                  isActive
                    ? "bg-slate-950 text-white shadow-lg shadow-slate-950/10"
                    : "text-slate-600 hover:bg-white/55 hover:text-slate-950"
                )}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>

      <div className="min-h-screen lg:ml-[268px]">
        <main className="flex min-w-0 flex-1 flex-col px-4 py-4 lg:px-6">
          <div className="mb-4 flex items-center justify-between rounded-3xl border border-slate-200/60 bg-white/58 px-4 py-3 shadow-sm backdrop-blur lg:hidden">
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
              className="rounded-xl border border-slate-200/70 bg-white/60 px-3 py-2 text-sm font-medium text-slate-600"
            >
              Boards
            </Link>
          </div>
          <div className="mb-4 lg:hidden">
            <CivicSessionButton />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
