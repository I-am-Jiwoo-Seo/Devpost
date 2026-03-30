import { z } from "zod";

import {
  meetingExecutionStateSchema,
  meetingPlanSchema,
} from "@/lib/agents/schemas/meeting-plan";
import { defineAgentTool } from "@/lib/agents/tools/tool-contract";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { createCalendarEventViaCivic } from "@/lib/civic/meeting-actions";

const createCalendarEventInputSchema = z
  .object({
    plan: meetingPlanSchema,
    executionState: meetingExecutionStateSchema.optional(),
    workspaceId: z.string().trim(),
    actor: z.custom<CivicWorkflowUser>(),
  })
  .strict();

const createCalendarEventOutputSchema = z
  .object({
    status: z.enum(["executed", "partial_success", "failed"]),
    note: z.string(),
    eventId: z.string().nullable(),
    htmlLink: z.string().nullable(),
    meetLink: z.string().nullable(),
    meetLinkStatus: z.enum(["created", "missing"]),
    attendees: z.array(
      z
        .object({
          email: z.string(),
          displayName: z.string().nullable(),
        })
        .strict()
    ),
    calendarId: z.string(),
  })
  .strict();

export const createCalendarEventTool = defineAgentTool<
  z.infer<typeof createCalendarEventInputSchema>,
  z.infer<typeof createCalendarEventOutputSchema>
>({
  name: "createCalendarEvent",
  displayLabel: "Create calendar event",
  description:
    "Create a Google Calendar event with an attached Google Meet link for a validated meeting plan.",
  inputSchema: createCalendarEventInputSchema,
  outputSchema: createCalendarEventOutputSchema,
  requiresPermissions: ["google.calendar.create_event"],
  mocked: false,
  async execute({ actor, plan, workspaceId }) {
    return createCalendarEventViaCivic({
      workspaceId,
      actor,
      plan,
    });
  },
});
