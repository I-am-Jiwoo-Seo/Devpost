import { AppShell } from "@/components/layout/app-shell";
import { BoardsHub } from "@/components/boards/boards-hub";
import { getBoardsForPage } from "@/lib/repositories/board-queries";

export default async function BoardsPage() {
  const boards = await getBoardsForPage();

  return (
    <AppShell>
      <BoardsHub boards={boards} />
    </AppShell>
  );
}


