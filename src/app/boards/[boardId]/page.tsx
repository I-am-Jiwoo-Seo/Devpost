import { notFound } from "next/navigation";

import { BoardView } from "@/components/boards/board-view";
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
      <BoardView board={board} />
    </AppShell>
  );
}
