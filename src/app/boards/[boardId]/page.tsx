import { notFound } from "next/navigation";

import { BoardDashboard } from "@/components/boards/board-dashboard";
import { BoardHeader } from "@/components/boards/board-header";
import { AppShell } from "@/components/layout/app-shell";
import { getBoardById } from "@/lib/mock-data";

interface BoardPageProps {
  params: Promise<{
    boardId: string;
  }>;
}

export default async function BoardPage({ params }: BoardPageProps) {
  const { boardId } = await params;
  const board = getBoardById(boardId);

  if (!board) {
    notFound();
  }

  return (
    <AppShell currentBoard={{ id: board.id, name: board.name }}>
      <div className="space-y-6">
        <BoardHeader
          boardId={board.id}
          title={board.name}
          description={board.subtitle}
        />
        <BoardDashboard board={board} />
      </div>
    </AppShell>
  );
}
