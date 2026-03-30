import { z } from "zod";

import {
  meetingExecutionStateSchema,
  meetingPlanSchema,
} from "@/lib/agents/schemas/meeting-plan";
import { defineAgentTool } from "@/lib/agents/tools/tool-contract";
import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { sendAgendaEmailViaCivic } from "@/lib/civic/meeting-actions";

const sendAgendaEmailInputSchema = z
  .object({
    plan: meetingPlanSchema,
    executionState: meetingExecutionStateSchema.optional(),
    workspaceId: z.string().trim(),
    actor: z.custom<CivicWorkflowUser>(),
  })
  .strict();

const sendAgendaEmailOutputSchema = z
  .object({
    status: z.enum(["executed", "failed"]),
    note: z.string(),
    messageId: z.string().nullable(),
    threadId: z.string().nullable(),
    recipients: z.array(z.string()),
    subject: z.string(),
    sentFromDraftId: z.string().nullable(),
  })
  .strict();

export const sendAgendaEmailTool = defineAgentTool<
  z.infer<typeof sendAgendaEmailInputSchema>,
  z.infer<typeof sendAgendaEmailOutputSchema>
>({
  name: "sendAgendaEmail",
  displayLabel: "Send agenda email",
  description:
    "Send the meeting agenda email through Gmail when the separate send permission is granted.",
  inputSchema: sendAgendaEmailInputSchema,
  outputSchema: sendAgendaEmailOutputSchema,
  requiresPermissions: ["gmail.send_email"],
  mocked: false,
  async execute({ actor, executionState, plan, workspaceId }) {
    return sendAgendaEmailViaCivic({
      workspaceId,
      actor,
      plan,
      executionState: executionState ?? null,
    });
  },
});
