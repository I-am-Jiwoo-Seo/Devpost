import { createApprovalDecision } from "@/lib/repositories/approvals";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { draftMeetingPlan } from "@/lib/agents/meeting-agent";
import { executeMeetingWorkflow } from "@/lib/workflows/meeting-execution";
import { getDiscordMessagePresentation } from "@/lib/discord/content";
import { listMessagesByIds } from "@/lib/repositories/messages";
import {
  createTaskArtifacts,
  createTaskTimelineEvents,
  getTaskById,
  listTaskSourceLinksByTaskIds,
  updateTaskById,
  type CreateTaskTimelineEventInput,
} from "@/lib/repositories/tasks";
import { listWorkspaceChannelsByWorkspaceId } from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateTaskArtifact } from "@/lib/tasks/generate-task-artifact";
import type { Artifact, SourceMessage, TimelineEvent } from "@/lib/types";

export interface ExecuteTaskResult {
  taskId: string;
  workspaceId: string;
  status: "executed";
  latestUpdate: string;
  executionStatus: string | null;
  approvalDecisionId: string;
  artifacts: Artifact[];
  timelineEvents: TimelineEvent[];
}

function toSourceMessages(
  messages: Awaited<ReturnType<typeof listMessagesByIds>>
): SourceMessage[] {
  return messages.map((message) => {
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
  });
}

function buildLatestUpdate(sourceCount: number): string {
  const label = `${sourceCount} ${sourceCount === 1 ? "source message" : "source messages"}`;
  return `Accepted for execution and converted into a concrete plan from ${label}.`;
}

function buildExecutionStatus(artifactTitle: string, checklistCount: number): string {
  const stepLabel = `${checklistCount} ${checklistCount === 1 ? "step" : "steps"}`;
  return `${artifactTitle} ready with ${stepLabel}.`;
}

function isMeetingExecutionCandidate(input: {
  title: string;
  aiReasoning: string;
  whyItMatters: string;
  sourceMessages: SourceMessage[];
}) {
  const text = [
    input.title,
    input.aiReasoning,
    input.whyItMatters,
    ...input.sourceMessages.map((message) => message.content),
  ]
    .join(" ")
    .toLowerCase();

  return ["meeting", "sync", "call", "invite", "meet", "link", "calendar"].some(
    (keyword) => text.includes(keyword)
  );
}

function hasMeetingWorkflowOutputs(
  executionState: Awaited<ReturnType<typeof executeMeetingWorkflow>>["executionState"]
) {
  return Boolean(
    executionState.calendarEvent ||
      executionState.gmailDraft ||
      executionState.gmailSend ||
      executionState.slackPost
  );
}

function buildMeetingLatestUpdate(sourceCount: number) {
  const label = `${sourceCount} ${sourceCount === 1 ? "source message" : "source messages"}`;
  return `Accepted and ran the meeting workflow from ${label}.`;
}

function buildMeetingExecutionStatus(
  workflowState: Awaited<ReturnType<typeof executeMeetingWorkflow>>["workflowState"],
  executionState: Awaited<ReturnType<typeof executeMeetingWorkflow>>["executionState"]
) {
  if (workflowState === "completed") {
    return executionState.slackPost?.status === "executed"
      ? "Meeting scheduled, Gmail prepared, and Slack updated with the link."
      : "Meeting scheduled and follow-up outputs were prepared successfully.";
  }

  if (workflowState === "partial_success") {
    return "Meeting workflow completed with partial success. Review the generated notes for the missing step.";
  }

  return "Meeting workflow executed.";
}

function buildMeetingArtifact(input: {
  title: string;
  sourceCount: number;
  workflowResult: Awaited<ReturnType<typeof executeMeetingWorkflow>>;
}) {
  const { executionState } = input.workflowResult;
  const lines = [
    `# ${input.title}`,
    "",
    `Workflow state: ${input.workflowResult.workflowState}`,
    `Source messages: ${input.sourceCount}`,
  ];

  if (executionState.calendarEvent) {
    lines.push("", "## Calendar event", executionState.calendarEvent.note);
    if (executionState.calendarEvent.htmlLink) {
      lines.push(`Calendar link: ${executionState.calendarEvent.htmlLink}`);
    }
    if (executionState.calendarEvent.meetLink) {
      lines.push(`Meet link: ${executionState.calendarEvent.meetLink}`);
    }
  }

  if (executionState.gmailDraft) {
    lines.push("", "## Gmail draft", executionState.gmailDraft.note);
    lines.push(`Subject: ${executionState.gmailDraft.subject}`);
  }

  if (executionState.gmailSend) {
    lines.push("", "## Email sent", executionState.gmailSend.note);
  }

  if (executionState.slackPost) {
    lines.push("", "## Slack update", executionState.slackPost.note);
    if (executionState.slackPost.channelId) {
      lines.push(`Channel: ${executionState.slackPost.channelId}`);
    }
  }

  return {
    kind: "meeting_note" as const,
    title: "Meeting workflow summary",
    content: lines.join("\n"),
  };
}

function toTimelineEvents(timelineEvents: Awaited<ReturnType<typeof createTaskTimelineEvents>>): TimelineEvent[] {
  return timelineEvents.map((event) => ({
    id: event.id,
    actorId: event.actorId,
    title: event.title,
    description: event.description,
    actor: event.actorLabel,
    timestamp: event.timestamp,
  }));
}

async function executeMeetingTask(input: {
  taskId: string;
  actor: CivicWorkflowUser;
  sourceMessages: SourceMessage[];
  rawMessages: Awaited<ReturnType<typeof listMessagesByIds>>;
  workspaceId: string;
  analysisRunId: string | null;
  title: string;
}) {
  const supabase = createSupabaseServerClient();
  const channels = await listWorkspaceChannelsByWorkspaceId(input.workspaceId, supabase);
  const channelNames = new Map(channels.map((channel) => [channel.id, channel.name] as const));
  const meetingPlan = await draftMeetingPlan(
    {
      runId: crypto.randomUUID(),
      workspaceId: input.workspaceId,
      messages: input.rawMessages.map((message) => {
        const presentation = getDiscordMessagePresentation(message.rawPayload, message.content);

        return {
          id: message.id,
          channelId: message.channelId,
          channelName: channelNames.get(message.channelId) ?? message.channelId,
          authorDisplayName: message.authorDisplayName || "Unknown User",
          slackUserId: message.externalAuthorId ?? null,
          content: presentation.content,
          timestamp: message.timestamp,
          createdAt: message.createdAt,
          externalMessageId: message.externalMessageId ?? null,
          threadId: null,
        };
      }),
    },
    {
      civicUser: input.actor,
    }
  );

  if (meetingPlan.plan.intent !== "schedule_meeting") {
    throw new Error(
      "[execute] The approved task looked like a meeting workflow, but the meeting plan is still incomplete or does not require scheduling."
    );
  }

  const workflowResult = await executeMeetingWorkflow({
    runId: meetingPlan.runId,
    action: "approve_and_run",
    plan: meetingPlan.plan,
    workspaceId: input.workspaceId,
    civicUser: input.actor,
  });

  if (!hasMeetingWorkflowOutputs(workflowResult.executionState)) {
    throw new Error(`[execute] ${workflowResult.note}`);
  }

  const approval = await createApprovalDecision(
    {
      taskId: input.taskId,
      workspaceId: input.workspaceId,
      actorId: input.actor.id,
      provider: "civic",
      status: "approved",
      rationale: `Accepted from the waiting for approval queue by ${input.actor.displayName} and executed as a meeting workflow.`,
    },
    supabase
  );

  const artifactInput = buildMeetingArtifact({
    title: input.title,
    sourceCount: input.sourceMessages.length,
    workflowResult,
  });
  const [artifact] = await createTaskArtifacts(
    [
      {
        taskId: input.taskId,
        analysisRunId: input.analysisRunId,
        kind: artifactInput.kind,
        title: artifactInput.title,
        content: artifactInput.content,
      },
    ],
    supabase
  );

  const updatedTask = await updateTaskById(
    input.taskId,
    {
      status: "executed",
      latestUpdate: buildMeetingLatestUpdate(input.sourceMessages.length),
      executionStatus: buildMeetingExecutionStatus(
        workflowResult.workflowState,
        workflowResult.executionState
      ),
    },
    supabase
  );

  const timelineInputs: CreateTaskTimelineEventInput[] = [
    {
      taskId: input.taskId,
      actorId: input.actor.id,
      title: "Task accepted for meeting execution",
      description:
        "A reviewer accepted this task and triggered the meeting workflow from the grounded Slack evidence.",
      actorLabel: input.actor.displayName,
      timestamp: approval.createdAt,
    },
  ];

  if (workflowResult.executionState.calendarEvent) {
    timelineInputs.push({
      taskId: input.taskId,
      actorId: null,
      title: "Calendar event created",
      description: workflowResult.executionState.calendarEvent.note,
      actorLabel: "Google Calendar",
      timestamp: new Date().toISOString(),
    });
  }

  if (workflowResult.executionState.calendarEvent?.meetLink) {
    timelineInputs.push({
      taskId: input.taskId,
      actorId: null,
      title: "Google Meet attached",
      description: "A Google Meet link was attached to the newly created event.",
      actorLabel: "Google Meet",
      timestamp: new Date().toISOString(),
    });
  }

  if (workflowResult.executionState.gmailDraft) {
    timelineInputs.push({
      taskId: input.taskId,
      actorId: null,
      title: "Agenda draft created",
      description: workflowResult.executionState.gmailDraft.note,
      actorLabel: "Gmail",
      timestamp: new Date().toISOString(),
    });
  }

  if (workflowResult.executionState.gmailSend) {
    timelineInputs.push({
      taskId: input.taskId,
      actorId: null,
      title: "Agenda email sent",
      description: workflowResult.executionState.gmailSend.note,
      actorLabel: "Gmail",
      timestamp: new Date().toISOString(),
    });
  }

  if (workflowResult.executionState.slackPost) {
    timelineInputs.push({
      taskId: input.taskId,
      actorId: null,
      title:
        workflowResult.executionState.slackPost.status === "failed"
          ? "Slack update failed"
          : "Meeting link posted to Slack",
      description: workflowResult.executionState.slackPost.note,
      actorLabel: "Slack",
      timestamp: new Date().toISOString(),
    });
  }

  const timelineEvents = await createTaskTimelineEvents(timelineInputs, supabase);

  return {
    taskId: input.taskId,
    workspaceId: input.workspaceId,
    status: "executed" as const,
    latestUpdate: updatedTask.latestUpdate,
    executionStatus: updatedTask.executionStatus,
    approvalDecisionId: approval.id,
    artifacts: artifact
      ? [
          {
            id: artifact.id,
            title: artifact.title,
            kind: artifact.kind,
            content: artifact.content,
          },
        ]
      : [],
    timelineEvents: toTimelineEvents(timelineEvents),
  };
}

async function executeChecklistTask(input: {
  taskId: string;
  actor: CivicWorkflowUser;
  task: NonNullable<Awaited<ReturnType<typeof getTaskById>>>;
  sourceMessages: SourceMessage[];
}) {
  const supabase = createSupabaseServerClient();
  const generatedArtifact = await generateTaskArtifact(
    {
      title: input.task.title,
      type: input.task.type,
      priority: input.task.priority,
      aiReasoning: input.task.aiReasoning,
      whyItMatters: input.task.whyItMatters,
    },
    input.sourceMessages
  );

  console.info(
    `[execute] artifact generated task=${input.taskId} source_messages=${input.sourceMessages.length}`
  );

  const approval = await createApprovalDecision(
    {
      taskId: input.task.id,
      workspaceId: input.task.workspaceId,
      actorId: input.actor.id,
      provider: "civic",
      status: "approved",
      rationale: `Accepted from the waiting for approval queue by ${input.actor.displayName}.`,
    },
    supabase
  );

  console.info(`[execute] approval written task=${input.taskId} approval=${approval.id}`);

  const [artifact] = await createTaskArtifacts(
    [
      {
        taskId: input.task.id,
        analysisRunId: input.task.analysisRunId,
        kind: generatedArtifact.kind,
        title: generatedArtifact.title,
        content: generatedArtifact.content,
      },
    ],
    supabase
  );

  console.info(
    `[execute] artifact persisted task=${input.taskId} artifact=${artifact?.id ?? "none"}`
  );

  const checklistCount = generatedArtifact.content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean).length;
  const latestUpdate = buildLatestUpdate(input.sourceMessages.length);
  const executionStatus = buildExecutionStatus(generatedArtifact.title, checklistCount);
  const updatedTask = await updateTaskById(
    input.task.id,
    {
      status: "executed",
      latestUpdate,
      executionStatus,
    },
    supabase
  );

  console.info(`[execute] task status updated task=${input.taskId} status=${updatedTask.status}`);

  const decisionTimestamp = approval.createdAt;
  const artifactTimestamp = artifact?.createdAt ?? new Date().toISOString();
  const timelineEvents = await createTaskTimelineEvents(
    [
      {
        taskId: input.task.id,
        actorId: input.actor.id,
        title: "Task accepted for execution",
        description:
          "A reviewer accepted this task from the waiting for approval queue and moved it into execution.",
        actorLabel: input.actor.displayName,
        timestamp: decisionTimestamp,
      },
      {
        taskId: input.task.id,
        actorId: null,
        title: "Execution plan generated",
        description: `${generatedArtifact.title} was generated from the grounded workspace evidence for this task.`,
        actorLabel: "Gemini",
        timestamp: artifactTimestamp,
      },
    ],
    supabase
  );

  console.info(
    `[execute] timeline events written task=${input.taskId} count=${timelineEvents.length}`
  );

  return {
    taskId: input.task.id,
    workspaceId: input.task.workspaceId,
    status: "executed" as const,
    latestUpdate: updatedTask.latestUpdate,
    executionStatus: updatedTask.executionStatus,
    approvalDecisionId: approval.id,
    artifacts: artifact
      ? [
          {
            id: artifact.id,
            title: artifact.title,
            kind: artifact.kind,
            content: artifact.content,
          },
        ]
      : [],
    timelineEvents: toTimelineEvents(timelineEvents),
  };
}

export async function executeTask(
  taskId: string,
  actor: CivicWorkflowUser
): Promise<ExecuteTaskResult> {
  const supabase = createSupabaseServerClient();
  const task = await getTaskById(taskId, supabase);

  if (!task) {
    throw new Error(`[execute] Task ${taskId} was not found.`);
  }

  if (task.status !== "waiting_approval") {
    throw new Error(
      `[execute] Task ${taskId} is not waiting for approval and cannot be executed.`
    );
  }

  console.info(`[execute] started task=${taskId}`);

  try {
    const sourceLinks = await listTaskSourceLinksByTaskIds([task.id], supabase);
    const messageIds = Array.from(new Set(sourceLinks.map((link) => link.messageId)));
    const messages = await listMessagesByIds(messageIds, supabase);
    const sourceMessages = toSourceMessages(messages);

    if (
      isMeetingExecutionCandidate({
        title: task.title,
        aiReasoning: task.aiReasoning,
        whyItMatters: task.whyItMatters,
        sourceMessages,
      })
    ) {
      console.info(`[execute] routing task=${taskId} through meeting workflow`);
      return executeMeetingTask({
        taskId,
        actor,
        sourceMessages,
        rawMessages: messages,
        workspaceId: task.workspaceId,
        analysisRunId: task.analysisRunId,
        title: task.title,
      });
    }

    return executeChecklistTask({
      taskId,
      actor,
      task,
      sourceMessages,
    });
  } catch (error) {
    console.error(`[execute] failed task=${taskId}`, error);
    throw error;
  }
}
