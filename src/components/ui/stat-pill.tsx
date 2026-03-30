import { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface StatPillProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  className?: string;
}

export function StatPill({ label, value, icon, className }: StatPillProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
        </div>
        {icon ? <div className="text-slate-400">{icon}</div> : null}
      </div>
    </div>
  );
}
