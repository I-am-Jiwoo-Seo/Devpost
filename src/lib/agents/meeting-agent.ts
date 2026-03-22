import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import {
  meetingPlanResponseSchema,
  type MeetingPlanRequest,
  type MeetingPlanResponse,
} from "@/lib/agents/schemas/meeting-plan";
import { buildMeetingPermissionReadiness } from "@/lib/agents/permission-planning";
import { proposeMeetingTool } from "@/lib/agents/tools/propose-meeting";
import { readSlackContextTool } from "@/lib/agents/tools/read-slack-context";
import {
  applyDemoScenarioToPlan,
  getDemoScenarioMetadata,
} from "@/lib/demo/workflow-fixtures";
import { isDemoModeEnabled } from "@/lib/demo/mode";

export async function draftMeetingPlan(
  input: MeetingPlanRequest,
  options?: {
    civicUser?: CivicWorkflowUser | null;
  }
): Promise<MeetingPlanResponse> {
  const startedAt = Date.now();
  const context = await readSlackContextTool.execute(input);

  console.info(
    `[meeting-agent] context loaded source=${context.source} messages=${context.messageCount} channels=${context.channelNames.join("|") || "none"}`
  );

  const initialPlan = await proposeMeetingTool.execute({ context });
  const readiness = await buildMeetingPermissionReadiness(
    initialPlan,
    options?.civicUser ?? null,
    {
      returnTo: input.returnTo ?? null,
    }
  );
  const plan = {
    ...initialPlan,
    requiredPermissions: readiness.requestedPermissions,
  };

  console.info(
    `[meeting-agent] plan generated intent=${plan.intent} confidence=${plan.confidence.toFixed(2)} permissions=${readiness.requestedPermissions.join("|") || "none"}`
  );

  const scenarioId =
    isDemoModeEnabled() && input.demoScenarioId ? input.demoScenarioId : null;
  const response = {
    runId: input.runId ?? crypto.randomUUID(),
    durationMs: Date.now() - startedAt,
    demo: {
      enabled: isDemoModeEnabled(),
      ...getDemoScenarioMetadata(scenarioId),
    },
    context: {
      source: context.source,
      workspaceId: context.workspaceId ?? null,
      fixtureId: context.fixtureId ?? null,
      channelId: context.channelId ?? null,
      threadId: context.threadId ?? null,
      channelNames: context.channelNames,
      messageCount: context.messageCount,
    },
    plan,
    permissionStatus: readiness.permissionStatus,
    googleStatus: readiness.googleStatus,
    nextActions: readiness.nextActions,
  } satisfies MeetingPlanResponse;

  return meetingPlanResponseSchema.parse(
    scenarioId ? applyDemoScenarioToPlan(response, scenarioId) : response
  );
}
