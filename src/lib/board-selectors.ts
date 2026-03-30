import type { Board, BoardStats, Priority, Task, TaskStatus, TaskType } from "@/lib/types";

export const taskStatusOrder: TaskStatus[] = [
  "waiting_approval",
  "executed",
  "dismissed",
];

export function isBoardActive(board: Board): boolean {
  return Date.now() - new Date(board.lastMessageAt).getTime() <= 1000 * 60 * 60 * 24 * 7;
}

export function getBoardStats(board: Board): BoardStats {
  return board.tasks.reduce<BoardStats>(
    (accumulator, task) => {
      accumulator.aiSuggestionsPending += task.nextMoves.length;

      switch (task.status) {
        case "waiting_approval":
          accumulator.waitingApproval += 1;
          accumulator.waitingForApproval += 1;
          accumulator.totalTasks += 1;
          break;
        case "executed":
          accumulator.executed += 1;
          accumulator.totalTasks += 1;
          break;
        case "dismissed":
          accumulator.dismissed += 1;
          break;
      }

      return accumulator;
    },
    {
      totalTasks: 0,
      waitingApproval: 0,
      executed: 0,
      dismissed: 0,
      waitingForApproval: 0,
      aiSuggestionsPending: 0,
    }
  );
}

export function getTasksByStatus(board: Board): Record<TaskStatus, Task[]> {
  return taskStatusOrder.reduce<Record<TaskStatus, Task[]>>(
    (accumulator, status) => {
      accumulator[status] = board.tasks.filter((task) => task.status === status);
      return accumulator;
    },
    {
      waiting_approval: [],
      executed: [],
      dismissed: [],
    }
  );
}

export function getSelectedChannels(board: Board) {
  return board.channels.filter((channel) => channel.isSelected);
}

export function getTeamMember(board: Board, memberId?: string) {
  return board.members.find((member) => member.id === memberId);
}

export function hasWaitingApproval(board: Board): boolean {
  return getBoardStats(board).waitingApproval > 0;
}

export function hasInExecution(board: Board): boolean {
  return getBoardStats(board).executed > 0;
}

export function getTaskTypeCount(
  board: Board,
  taskType: TaskType,
  taskPriority?: Priority
): number {
  return board.tasks.filter(
    (task) =>
      task.status !== "dismissed" &&
      task.type === taskType &&
      (taskPriority ? task.priority === taskPriority : true)
  ).length;
}
