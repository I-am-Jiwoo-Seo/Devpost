import { ReactNode } from "react";

import { Card } from "@/components/ui/card";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <Card className="border-dashed bg-slate-50/70">
      <div className="flex min-h-52 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
          Empty State
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-950">{title}</h3>
          <p className="max-w-md text-sm leading-6 text-slate-500">
            {description}
          </p>
        </div>
        {action}
      </div>
    </Card>
  );
}
