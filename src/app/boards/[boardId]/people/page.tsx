import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { PeopleForm } from "@/components/people/people-form";
import { getBoardPeopleForPage } from "@/lib/repositories/board-queries";

interface BoardPeoplePageProps {
  params: Promise<{
    boardId: string;
  }>;
}

export default async function BoardPeoplePage({ params }: BoardPeoplePageProps) {
  const { boardId } = await params;
  const board = await getBoardPeopleForPage(boardId);

  if (!board) {
    notFound();
  }

  return (
    <AppShell currentBoard={{ id: board.id, name: board.name }}>
      <PeopleForm board={board} />
    </AppShell>
  );
}

