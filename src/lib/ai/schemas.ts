import { z } from "zod";

export const analyzeProposalTypeSchema = z.enum([
  "bug",
  "feature",
  "task",
  "decision",
  "risk",
  "question",
]);

export const analyzeProposalPrioritySchema = z.enum([
  "low",
  "medium",
  "high",
  "urgent",
]);

export const analyzeProposalExecutionTypeSchema = z.enum([
  "automatic",
  "user_action",
]);

export const analyzeProposalVerificationTypeSchema = z.enum([
  "none",
  "civic",
]);

export const analyzeProposalSuggestedOutputTypeSchema = z.enum([
  "none",
  "checklist",
  "message_preview",
  "meeting_note",
]);

export const analyzeProposalOwnerTypeSchema = z.enum([
  "current_user",
  "other_person",
  "shared",
  "unknown",
]);

export const analyzeProposalSchema = z.object({
  title: z.string().trim().min(1),
  type: analyzeProposalTypeSchema,
  priority: analyzeProposalPrioritySchema,
  confidence: z.number(),
  execution_type: analyzeProposalExecutionTypeSchema,
  requires_verification: z.boolean().default(false),
  verification_type: analyzeProposalVerificationTypeSchema.default("none"),
  suggested_output_type: analyzeProposalSuggestedOutputTypeSchema.default("none"),
  relevant_to_user: z.boolean().default(false),
  relevance_reason: z.string().trim().min(1),
  owner_name: z.string().trim().nullable().default(null),
  owner_type: analyzeProposalOwnerTypeSchema.default("unknown"),
  requires_user_action: z.boolean().default(false),
  ai_reasoning: z.string().trim().min(1),
  why_it_matters: z.string().trim().min(1),
  source_message_ids: z.array(z.string().trim().min(1)).default([]),
});

export const analyzeResponseSchema = z.object({
  summary: z.string().trim().default(""),
  proposals: z.array(analyzeProposalSchema).default([]),
});

export type AnalyzeProposal = z.infer<typeof analyzeProposalSchema>;
export type AnalyzeResponse = z.infer<typeof analyzeResponseSchema>;

export const analyzeResponseJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: {
      type: "string",
    },
    proposals: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          type: {
            type: "string",
            enum: ["bug", "feature", "task", "decision", "risk", "question"],
          },
          priority: {
            type: "string",
            enum: ["low", "medium", "high", "urgent"],
          },
          confidence: { type: "number" },
          execution_type: {
            type: "string",
            enum: ["automatic", "user_action"],
          },
          requires_verification: {
            type: "boolean",
          },
          verification_type: {
            type: "string",
            enum: ["none", "civic"],
          },
          suggested_output_type: {
            type: "string",
            enum: ["none", "checklist", "message_preview", "meeting_note"],
          },
          relevant_to_user: {
            type: "boolean",
          },
          relevance_reason: { type: "string" },
          owner_name: {
            type: ["string", "null"],
          },
          owner_type: {
            type: "string",
            enum: ["current_user", "other_person", "shared", "unknown"],
          },
          requires_user_action: {
            type: "boolean",
          },
          ai_reasoning: { type: "string" },
          why_it_matters: { type: "string" },
          source_message_ids: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "title",
          "type",
          "priority",
          "confidence",
          "execution_type",
          "requires_verification",
          "verification_type",
          "suggested_output_type",
          "relevant_to_user",
          "relevance_reason",
          "owner_name",
          "owner_type",
          "requires_user_action",
          "ai_reasoning",
          "why_it_matters",
          "source_message_ids",
        ],
      },
    },
  },
  required: ["summary", "proposals"],
} as const;
