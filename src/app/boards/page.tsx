import { AppShell } from "@/components/layout/app-shell";
import { BoardsHub } from "@/components/boards/boards-hub";
import { getBoards } from "@/lib/mock-data";

export default function BoardsPage() {
  const boards = getBoards();

  return (
    <AppShell>
      <BoardsHub boards={boards} />
    </AppShell>
  );
}
