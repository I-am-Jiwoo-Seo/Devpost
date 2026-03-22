import { z } from "zod";

import {
  meetingExecutionStateSchema,
  meetingPlanSchema,
} from "@/lib/agents/schemas/meeting-plan";
import { defineAgentTool } from "@/lib/agents/tools/tool-contract";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { draftAgendaEmailViaCivic } from "@/lib/civic/meeting-actions";

const draftAgendaEmailInputSchema = z
  .object({
    plan: meetingPlanSchema,
    executionState: meetingExecutionStateSchema.optional(),
    workspaceId: z.string().trim(),
    actor: z.custom<CivicWorkflowUser>(),
  })
  .strict();

const draftAgendaEmailOutputSchema = z
  .object({
    status: z.enum(["executed", "partial_success", "failed"]),
    note: z.string(),
    draftId: z.string().nullable(),
    messageId: z.string().nullable(),
    threadId: z.string().nullable(),
    recipients: z.array(z.string()),
    subject: z.string(),
  })
  .strict();

export const draftAgendaEmailTool = defineAgentTool<
  z.infer<typeof draftAgendaEmailInputSchema>,
  z.infer<typeof draftAgendaEmailOutputSchema>
>({
  name: "draftAgendaEmail",
  displayLabel: "Draft agenda email",
  description: "Create a Gmail draft for the meeting agenda and attendees.",
  inputSchema: draftAgendaEmailInputSchema,
  outputSchema: draftAgendaEmailOutputSchema,
  requiresPermissions: ["gmail.compose_draft"],
  mocked: false,
  async execute({ actor, executionState, plan, workspaceId }) {
    return draftAgendaEmailViaCivic({
      workspaceId,
      actor,
      plan,
      executionState: executionState ?? null,
    });
  },
});
