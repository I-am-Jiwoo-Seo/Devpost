import { z } from "zod";

import { generateStructuredGeminiOutput } from "@/lib/ai/client";
import type { SourceMessage } from "@/lib/types";

const artifactSchema = z.object({
  title: z.string().trim().min(1),
  checklist_items: z.array(z.string().trim().min(1)).min(3).max(8),
});

export interface GeneratedTaskArtifact {
  title: string;
  kind: "checklist";
  content: string;
}

export interface TaskArtifactPromptInput {
  title: string;
  type: string;
  priority: string;
  aiReasoning: string;
  whyItMatters: string;
}

function buildArtifactPrompt(
  task: TaskArtifactPromptInput,
  sourceMessages: SourceMessage[]
): string {
  const sourceBlock = sourceMessages
    .slice(0, 8)
    .map(
      (message) =>
        [
          `message_id: ${message.id}`,
          `author: ${message.userName}`,
          `timestamp: ${message.timestamp}`,
          `content: ${message.content}`,
        ].join("\n")
    )
    .join("\n\n---\n\n");

  return `
You are generating an execution checklist for an AlterMind task.

Return a concise, actionable checklist that an operator could immediately use.

Rules:
- Keep the checklist specific to the task and grounded in the source messages.
- Return between 3 and 8 checklist items.
- Each item should be a short imperative action.
- Do not include filler, caveats, or commentary outside the schema.

Task:
- title: ${task.title}
- type: ${task.type}
- priority: ${task.priority}
- ai_reasoning: ${task.aiReasoning}
- why_it_matters: ${task.whyItMatters}

Source messages:
${sourceBlock || "No linked source messages were available. Use the task fields above."}
`.trim();
}

export async function generateTaskArtifact(
  task: TaskArtifactPromptInput,
  sourceMessages: SourceMessage[]
): Promise<GeneratedTaskArtifact> {
  const response = await generateStructuredGeminiOutput({
    prompt: buildArtifactPrompt(task, sourceMessages),
    responseJsonSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string" },
        checklist_items: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["title", "checklist_items"],
    },
  });

  const parsed = artifactSchema.parse(JSON.parse(response.text));
  const content = parsed.checklist_items
    .map((item, index) => `${index + 1}. ${item}`)
    .join("\n");

  return {
    title: parsed.title,
    kind: "checklist",
    content,
  };
}
