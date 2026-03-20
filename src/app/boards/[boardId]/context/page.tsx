import { notFound } from "next/navigation";

import { ContextForm } from "@/components/context/context-form";
import { AppShell } from "@/components/layout/app-shell";
import { getBoardById } from "@/lib/mock-data";

interface BoardContextPageProps {
  params: Promise<{
    boardId: string;
  }>;
}

export default async function BoardContextPage({ params }: BoardContextPageProps) {
  const { boardId } = await params;
  const board = getBoardById(boardId);

  if (!board) {
    notFound();
  }

  return (
    <AppShell currentBoard={{ id: board.id, name: board.name }}>
      <ContextForm board={board} />
    </AppShell>
  );
}
