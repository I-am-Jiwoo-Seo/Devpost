import { z } from "zod";

import { generateStructuredGeminiOutput } from "@/lib/ai/client";
import { DEFAULT_GEMINI_MODEL } from "@/lib/env";

const boardContextSummarySchema = z
  .object({
    status: z.string().trim().min(1).max(80),
    overview: z.string().trim().min(1).max(320),
    aiFocus: z.array(z.string().trim().min(1).max(140)).min(2).max(4),
    approvalBoundaries: z.array(z.string().trim().min(1).max(140)).min(2).max(4),
    watchFor: z.array(z.string().trim().min(1).max(140)).min(2).max(4),
  })
  .strict();

const boardContextSummaryJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    status: { type: "string" },
    overview: { type: "string" },
    aiFocus: {
      type: "array",
      items: { type: "string" },
    },
    approvalBoundaries: {
      type: "array",
      items: { type: "string" },
    },
    watchFor: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["status", "overview", "aiFocus", "approvalBoundaries", "watchFor"],
} as const;

function buildPrompt(input: { boardName: string; context: string }) {
  return [
    "You are generating a concise operating summary for a board in Altermind.",
    "Interpret the board context as instructions for how AI should behave on this board.",
    "Keep the summary practical, concise, and board-ops focused.",
    "Do not write an essay.",
    "Do not mention Discord.",
    "Prefer Slack/workspace-neutral wording.",
    "Return concise sections only.",
    "",
    `Board name: ${input.boardName}`,
    "",
    "Board context:",
    input.context,
    "",
    "Extract:",
    "- a short status line",
    "- a concise overview of the board and team/project context",
    "- the top AI focus areas",
    "- approval-sensitive boundaries",
    "- signals the AI should watch for",
  ].join("\n");
}

function toMarkdown(summary: z.infer<typeof boardContextSummarySchema>) {
  const lines = [
    `## ${summary.status}`,
    "",
    summary.overview,
    "",
    "### AI Focus",
    ...summary.aiFocus.map((item) => `- ${item}`),
    "",
    "### Approval Boundaries",
    ...summary.approvalBoundaries.map((item) => `- ${item}`),
    "",
    "### Watch For",
    ...summary.watchFor.map((item) => `- ${item}`),
  ];

  return lines.join("\n");
}

export async function generateBoardContextSummary(input: {
  boardName: string;
  context: string;
}) {
  const response = await generateStructuredGeminiOutput({
    model: DEFAULT_GEMINI_MODEL,
    prompt: buildPrompt(input),
    responseJsonSchema: boardContextSummaryJsonSchema,
  });

  const parsed = boardContextSummarySchema.parse(JSON.parse(response.text));

  return {
    model: response.model,
    markdown: toMarkdown(parsed),
    structured: parsed,
  };
}
