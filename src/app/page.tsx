import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.18),_transparent_48%),linear-gradient(180deg,_#f8fbff_0%,_#eef4ff_100%)] px-6 py-16">
      <div className="w-full max-w-xl rounded-[32px] border border-slate-200/80 bg-white/88 p-10 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
          AI Encode 2026
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">
          AlterMind
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          Slack-driven AI project operations with approval-aware execution for meeting planning,
          calendar coordination, and follow-up workflows.
        </p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/boards"
            className="inline-flex items-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Open Boards
          </Link>
        </div>
      </div>
    </main>
  );
}
