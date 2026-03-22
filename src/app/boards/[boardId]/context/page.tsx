import { notFound } from "next/navigation";

import { ContextForm } from "@/components/context/context-form";
import { AppShell } from "@/components/layout/app-shell";
import { getBoardContextForPage } from "@/lib/repositories/board-queries";

interface BoardContextPageProps {
  params: Promise<{
    boardId: string;
  }>;
}

export default async function BoardContextPage({ params }: BoardContextPageProps) {
  const { boardId } = await params;
  const board = await getBoardContextForPage(boardId);

  if (!board) {
    notFound();
  }

  return (
    <AppShell currentBoard={{ id: board.id, name: board.name }}>
      <ContextForm board={board} />
    </AppShell>
  );
}


