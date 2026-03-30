import { notFound } from "next/navigation";

import { BoardView } from "@/components/boards/board-view";
import { AppShell } from "@/components/layout/app-shell";
import { getBoardForPage } from "@/lib/repositories/board-queries";

interface BoardPageProps {
  params: Promise<{
    boardId: string;
  }>;
}

export default async function BoardPage({ params }: BoardPageProps) {
  const { boardId } = await params;
  const board = await getBoardForPage(boardId);

  if (!board) {
    notFound();
  }

  return (
    <AppShell currentBoard={{ id: board.id, name: board.name }}>
      <BoardView board={board} />
    </AppShell>
  );
}


