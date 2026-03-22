import type { ZodType } from "zod";

import type { AgentPermissionId } from "@/lib/permissions/permissions";

export interface AgentToolDefinition<TInput, TOutput> {
  name: string;
  description: string;
  displayLabel?: string;
  inputSchema: ZodType<TInput>;
  outputSchema: ZodType<TOutput>;
  requiresPermissions: AgentPermissionId[];
  mocked?: boolean;
  execute(input: TInput): Promise<TOutput>;
}

export function defineAgentTool<TInput, TOutput>(
  definition: AgentToolDefinition<TInput, TOutput>
): AgentToolDefinition<TInput, TOutput> {
  return definition;
}
