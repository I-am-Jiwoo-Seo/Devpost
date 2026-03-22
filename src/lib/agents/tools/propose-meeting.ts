import { z } from "zod";

import { generateStructuredGeminiOutput } from "@/lib/ai/client";
import {
  buildEmptyMeetingPlan,
  meetingContextSchema,
  meetingPlanJsonSchema,
  meetingPlanSchema,
  type MeetingContext,
  type MeetingPlan,
} from "@/lib/agents/schemas/meeting-plan";
import { formatMeetingContextForPrompt } from "@/lib/agents/slack-context";
import { defineAgentTool } from "@/lib/agents/tools/tool-contract";
import { getMeetingAgentEnv } from "@/lib/env";

const proposeMeetingInputSchema = z
  .object({
    context: meetingContextSchema,
  })
  .strict();

const meetingPlanModelSchema = meetingPlanSchema;

function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

function normalizeMeetingPlan(plan: MeetingPlan): MeetingPlan {
  return meetingPlanSchema.parse({
    ...plan,
    confidence: clampConfidence(plan.confidence),
    title: plan.title.trim(),
    summary: plan.summary.trim(),
    rationale: plan.rationale.trim(),
    requiredPermissions: [],
    agendaItems: Array.from(new Set(plan.agendaItems)),
    actionItems: Array.from(new Set(plan.actionItems)),
    missingInformation: Array.from(new Set(plan.missingInformation)),
    attendees: plan.attendees.map((attendee) => ({
      ...attendee,
      displayName: attendee.displayName.trim(),
      slackUserId: attendee.slackUserId?.trim() || null,
      email: attendee.email?.trim() || null,
    })),
    proposedTime: {
      ...plan.proposedTime,
      naturalLanguage: plan.proposedTime.naturalLanguage?.trim() || null,
      isoStart: plan.proposedTime.isoStart?.trim() || null,
      isoEnd: plan.proposedTime.isoEnd?.trim() || null,
      timezone: plan.proposedTime.timezone?.trim() || null,
    },
    sourceMessages: plan.sourceMessages.map((message) => ({
      ...message,
      excerpt: message.excerpt.trim(),
      authorDisplayName: message.authorDisplayName.trim(),
      channelName: message.channelName.trim(),
      messageId: message.messageId.trim(),
    })),
    status: "draft",
  });
}

function buildMeetingPrompt(context: MeetingContext): string {
  return [
    "You are AlterMind's meeting-planning agent.",
    "Decide conservatively whether the Slack conversation below should produce a meeting plan.",
    "Return schedule_meeting only when the conversation clearly asks for a sync, call, meeting, review session, or direct coordination block that is best handled live.",
    "Return needs_clarification when a meeting seems likely but critical details are missing.",
    "Return no_action when the conversation is normal chat, status updates, or coordination that does not require a meeting.",
    "Never claim that calendar, email, or identity actions were executed.",
    "Do not invent attendees or times unless weakly inferred from the messages, and label inferred data clearly.",
    "Use sourceMessages to cite only the most relevant supporting messages.",
    "Set status to draft.",
    "Leave requiredPermissions empty. AlterMind determines permissions deterministically in application code.",
    "Only describe the meeting plan itself, not authorization decisions.",
    `Context source: ${context.source}`,
    `Channel names: ${context.channelNames.join(", ") || "unknown"}`,
    `Message count: ${context.messageCount}`,
    `Current timestamp: ${new Date().toISOString()}`,
    "",
    "Slack context:",
    formatMeetingContextForPrompt(context.messages),
  ].join("\n");
}

export const proposeMeetingTool = defineAgentTool<
  z.infer<typeof proposeMeetingInputSchema>,
  MeetingPlan
>({
  name: "proposeMeeting",
  description:
    "Uses the direct Gemini structured-output path to turn Slack context into a meeting plan draft.",
  inputSchema: proposeMeetingInputSchema,
  outputSchema: meetingPlanSchema,
  requiresPermissions: [],
  mocked: false,
  async execute(rawInput) {
    const input = proposeMeetingInputSchema.parse(rawInput);

    if (!input.context.messages.length) {
      return buildEmptyMeetingPlan({
        summary: "No usable Slack context was available for meeting analysis.",
        rationale:
          "The meeting agent did not receive any analyzable Slack messages, so it could not justify a meeting proposal.",
        missingInformation: ["Provide Slack messages, a channel selection, or a thread to analyze."],
      });
    }

    const { MEETING_AGENT_MODEL } = getMeetingAgentEnv();
    const response = await generateStructuredGeminiOutput({
      model: MEETING_AGENT_MODEL,
      prompt: buildMeetingPrompt(input.context),
      responseJsonSchema: meetingPlanJsonSchema,
    });
    const rawText = response.text.trim();

    if (!rawText) {
      throw new Error("[meeting-agent] Gemini returned no structured meeting plan output.");
    }

    let output: MeetingPlan;

    try {
      output = meetingPlanModelSchema.parse(JSON.parse(rawText) as unknown);
    } catch (error) {
      throw new Error(
        `[meeting-agent] Failed to parse structured meeting plan output: ${
          error instanceof Error ? error.message : "Unknown parse error"
        }`
      );
    }

    return normalizeMeetingPlan(output);
  },
});
