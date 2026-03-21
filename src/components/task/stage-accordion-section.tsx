"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface StageAccordionSectionProps {
  title: string;
  subtitle?: string;
  meta?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function StageAccordionSection({
  title,
  subtitle,
  meta,
  open,
  onToggle,
  children,
}: StageAccordionSectionProps) {
  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-4 rounded-3xl px-5 py-4 text-left transition hover:bg-slate-50/70"
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight text-slate-950">{title}</h3>
            {meta ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                {meta}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p className="max-w-2xl text-sm leading-6 text-slate-500">{subtitle}</p>
          ) : null}
        </div>

        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
        </span>
      </button>

      {open ? (
        <div className="animate-in fade-in-0 slide-in-from-top-1 px-5 pb-5 duration-200">
          <div className="border-t border-slate-200/80 pt-4">{children}</div>
        </div>
      ) : null}
    </section>
  );
}
