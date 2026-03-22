import type { ApprovalDecision } from "@/lib/contracts/approvals";
import {
  normalizeBoardPermissionPolicy,
  resolveBoardPermissionRuntime,
} from "@/lib/boards/permission-policy";
import type { TaskArtifact } from "@/lib/contracts/analysis";
import type { ChannelRole, ContextGoal, WorkspaceContext } from "@/lib/contracts/context";
import type { DiscordMessage } from "@/lib/contracts/messages";
import type { TaskRecord, TaskSourceLink, TaskTimelineEvent } from "@/lib/contracts/tasks";
import type { Workspace, WorkspaceChannel, WorkspaceMember } from "@/lib/contracts/workspaces";
import { getDiscordMessagePresentation } from "@/lib/discord/content";
import { getOptionalCivicMcpEnv } from "@/lib/env";
import type { Artifact, Board, BoardContext, Channel, SourceMessage, Task, TeamMember } from "@/lib/types";

const defaultDetectionPreferences: BoardContext["detectionPreferences"] = {
  bug: true,
  deadline: true,
  decision: true,
  idea: true,
  task: true,
};

export interface BoardAggregateRecord {
  workspace: Workspace;
  channels: WorkspaceChannel[];
  members: WorkspaceMember[];
  context: WorkspaceContext | null;
  goals: ContextGoal[];
  channelRoles: ChannelRole[];
  tasks: TaskRecord[];
  taskSourceLinks: TaskSourceLink[];
  timelineEvents: TaskTimelineEvent[];
  messages: DiscordMessage[];
  recentMessages?: DiscordMessage[];
  artifacts: TaskArtifact[];
  approvalDecisions: ApprovalDecision[];
}

function toCategoryLabel(value: Workspace["category"]) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function toServerIcon(workspace: Workspace) {
  if (workspace.serverIcon.trim()) {
    return workspace.serverIcon;
  }

  const derived = workspace.name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return derived || "AI";
}

function toRouteBoardId(workspace: Workspace) {
  return workspace.slug || workspace.id;
}

function toAiSummary(workspace: Workspace) {
  return workspace.aiSummary || "AI board summary will appear here once analysis data is available.";
}

function toUiSourceMessage(message: DiscordMessage): SourceMessage {
  const presentation = getDiscordMessagePresentation(message.rawPayload, message.content);

  return {
    id: message.id,
    channelId: message.channelId,
    userName: message.authorDisplayName,
    timestamp: message.timestamp,
    createdAt: message.createdAt,
    content: presentation.content,
    highlights: [],
    contentHint: presentation.contentHint,
  };
}

function mapChannels(channels: WorkspaceChannel[]): Channel[] {
  return channels.map((channel) => ({
    id: channel.id,
    name: channel.name,
    purpose: channel.purpose,
    linkedMessageCount: channel.linkedMessageCount,
    isSelected: channel.isSelected,
    externalChannelId: channel.externalDiscordChannelId ?? undefined,
  }));
}

function mapMembers(members: WorkspaceMember[]): TeamMember[] {
  return members.map((member) => ({
    id: member.id,
    name: member.name,
    role: member.role,
    avatarFallback: member.avatarFallback,
    focus: member.focus,
  }));
}

function mapGoals(goals: ContextGoal[]): BoardContext["goals"] {
  return goals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    dueDate: goal.dueDate ?? "",
    priority: goal.priority,
  }));
}

function mapChannelRoles(channelRoles: ChannelRole[]): BoardContext["channelRoles"] {
  return channelRoles.map((role) => ({
    channelId: role.channelId,
    purpose: role.purpose,
  }));
}

function groupTaskSourceLinks(links: TaskSourceLink[]) {
  return links.reduce<Map<string, TaskSourceLink[]>>((accumulator, link) => {
    const current = accumulator.get(link.taskId) ?? [];
    current.push(link);
    accumulator.set(link.taskId, current);
    return accumulator;
  }, new Map());
}

function groupTaskTimelineEvents(events: TaskTimelineEvent[]) {
  return events.reduce<Map<string, TaskTimelineEvent[]>>((accumulator, event) => {
    const current = accumulator.get(event.taskId) ?? [];
    current.push(event);
    accumulator.set(event.taskId, current);
    return accumulator;
  }, new Map());
}

function groupTaskArtifacts(artifacts: TaskArtifact[]) {
  return artifacts.reduce<Map<string, TaskArtifact[]>>((accumulator, artifact) => {
    const current = accumulator.get(artifact.taskId) ?? [];
    current.push(artifact);
    accumulator.set(artifact.taskId, current);
    return accumulator;
  }, new Map());
}

function groupMessages(messages: DiscordMessage[]) {
  return messages.reduce<Map<string, DiscordMessage>>((accumulator, message) => {
    accumulator.set(message.id, message);
    return accumulator;
  }, new Map());
}

function mapSourceMessages(
  taskId: string,
  taskSourceLinks: Map<string, TaskSourceLink[]>,
  messagesById: Map<string, DiscordMessage>
): SourceMessage[] {
  const links = taskSourceLinks.get(taskId) ?? [];
  const groupedByMessageId = new Map<string, TaskSourceLink[]>();

  for (const link of links) {
    const current = groupedByMessageId.get(link.messageId) ?? [];
    current.push(link);
    groupedByMessageId.set(link.messageId, current);
  }

  return Array.from(groupedByMessageId.entries())
    .map(([messageId, groupedLinks]) => {
      const message = messagesById.get(messageId);

      if (!message) {
        return null;
      }

      const uiMessage = toUiSourceMessage(message);
      const highlights = Array.from(new Set(groupedLinks.flatMap((link) => link.highlightText)));

      return {
        ...uiMessage,
        highlights,
      };
    })
    .filter((message): message is SourceMessage => message !== null)
    .sort(
      (left, right) =>
        new Date(left.timestamp || left.createdAt || 0).getTime() -
        new Date(right.timestamp || right.createdAt || 0).getTime()
    );
}

function mapRecentMessages(messages: DiscordMessage[]): SourceMessage[] {
  return messages.map(toUiSourceMessage);
}

function mapTimeline(taskId: string, taskEvents: Map<string, TaskTimelineEvent[]>) {
  return (taskEvents.get(taskId) ?? [])
    .slice()
    .sort(
      (left, right) =>
        new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime()
    )
    .map((event) => ({
      id: event.id,
      actorId: event.actorId,
      timestamp: event.timestamp,
      title: event.title,
      description: event.description,
      actor: event.actorLabel,
    }));
}

function mapArtifacts(taskId: string, taskArtifacts: Map<string, TaskArtifact[]>): Artifact[] {
  return (taskArtifacts.get(taskId) ?? []).map((artifact) => ({
    id: artifact.id,
    title: artifact.title,
    kind: artifact.kind,
    content: artifact.content,
  }));
}

function mapContext(
  members: WorkspaceMember[],
  context: WorkspaceContext | null,
  goals: ContextGoal[],
  channelRoles: ChannelRole[]
): BoardContext {
  const permissionPolicy = normalizeBoardPermissionPolicy(context?.permissionPolicy);
  const civicMcpEnv = getOptionalCivicMcpEnv();

  return {
    projectOverview: context?.projectOverview ?? "",
    contextSummary: context?.contextSummary ?? null,
    contextSummaryUpdatedAt: context?.contextSummaryUpdatedAt ?? null,
    goals: mapGoals(goals),
    teamRoles: mapMembers(members),
    channelRoles: mapChannelRoles(channelRoles),
    permissionPolicy,
    permissionRuntime: resolveBoardPermissionRuntime({
      policy: permissionPolicy,
      globalMcpUrl: civicMcpEnv.CIVIC_MCP_URL,
      hasCivicToken: Boolean(civicMcpEnv.CIVIC_TOKEN),
    }),
    detectionPreferences: defaultDetectionPreferences,
    aiBehavior: {
      sensitivity: context?.sensitivity ?? "Balanced",
      autoGroupRelatedDiscussion: context?.autoGroupRelatedDiscussion ?? true,
      suggestActionsAutomatically: context?.suggestActionsAutomatically ?? true,
    },
  };
}

function mapTaskRecord(
  task: TaskRecord,
  workspace: Workspace,
  taskSourceLinks: Map<string, TaskSourceLink[]>,
  messagesById: Map<string, DiscordMessage>,
  taskEvents: Map<string, TaskTimelineEvent[]>,
  taskArtifacts: Map<string, TaskArtifact[]>
): Task {
  const sourceMessages = mapSourceMessages(task.id, taskSourceLinks, messagesById);
  const boardId = toRouteBoardId(workspace);

  return {
    id: task.id,
    boardId,
    title: task.title,
    type: task.type,
    status: task.status,
    priority: task.priority,
    confidence: task.confidence,
    assigneeId: task.assigneeMemberId ?? undefined,
    dueDate: task.dueDate ?? undefined,
    latestUpdate: task.latestUpdate,
    executionStatus: task.executionStatus ?? undefined,
    relevantToUser: task.relevantToUser,
    relevanceReason: task.relevanceReason || undefined,
    ownerName: task.ownerName ?? undefined,
    ownerType: task.ownerType,
    requiresUserAction: task.requiresUserAction,
    aiReasoning: task.aiReasoning,
    whyItMatters: task.whyItMatters,
    sourceChannelIds: Array.from(new Set(sourceMessages.map((message) => message.channelId))),
    sourceMessages,
    timeline: mapTimeline(task.id, taskEvents),
    nextMoves: [],
    outputs: mapArtifacts(task.id, taskArtifacts),
  };
}

export function mapBoardAggregateToBoard(record: BoardAggregateRecord): Board {
  const taskSourceLinks = groupTaskSourceLinks(record.taskSourceLinks);
  const taskEvents = groupTaskTimelineEvents(record.timelineEvents);
  const taskArtifacts = groupTaskArtifacts(record.artifacts);
  const messagesById = groupMessages(record.messages);

  return {
    id: toRouteBoardId(record.workspace),
    name: record.workspace.name || record.workspace.slug || "Untitled Workspace",
    subtitle: record.workspace.subtitle || "Workspace board",
    aiSummary: toAiSummary(record.workspace),
    serverIcon: toServerIcon(record.workspace),
    category: toCategoryLabel(record.workspace.category),
    lastSyncedAt: record.workspace.lastSyncedAt ?? record.workspace.updatedAt,
    lastMessageAt: record.workspace.lastMessageAt ?? record.workspace.updatedAt,
    channels: mapChannels(record.channels),
    members: mapMembers(record.members),
    tasks: record.tasks.map((task) =>
      mapTaskRecord(
        task,
        record.workspace,
        taskSourceLinks,
        messagesById,
        taskEvents,
        taskArtifacts
      )
    ),
    context: mapContext(record.members, record.context, record.goals, record.channelRoles),
    recentMessages: mapRecentMessages(record.recentMessages ?? []),
  };
}

export function mapBoardAggregatesToBoards(records: BoardAggregateRecord[]): Board[] {
  return records.map(mapBoardAggregateToBoard);
}

// TODO: Milestone 2 should populate next moves from structured AI output instead of
// leaving them empty in the database-backed path.
// TODO: Later milestones can project approval decisions into richer UI approval state.



