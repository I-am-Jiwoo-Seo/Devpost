import { z } from "zod";

import {
  getPermissionDefinition,
  isPermissionId,
  permissionIdSchema,
  type AgentPermissionId,
} from "@/lib/permissions/permissions";

export const authorizationModeSchema = z.enum([
  "civic_live",
  "dev_fallback",
  "disabled",
  "unauthenticated",
]);

export const permissionDefinitionSchema = z
  .object({
    id: permissionIdSchema,
    label: z.string(),
    description: z.string(),
    riskLevel: z.enum(["low", "medium", "high"]),
    category: z.enum(["google_calendar", "gmail"]),
    tools: z.array(z.string()),
  })
  .strict();

export const toolPermissionStatusSchema = z
  .object({
    toolName: z.string(),
    label: z.string(),
    description: z.string(),
    requiresPermissions: z.array(permissionIdSchema),
    grantedPermissions: z.array(permissionIdSchema),
    missingPermissions: z.array(permissionIdSchema),
    status: z.enum(["available", "blocked", "not_required"]),
    mocked: z.boolean(),
  })
  .strict();

export const permissionStatusResultSchema = z
  .object({
    mode: authorizationModeSchema,
    requestedPermissions: z.array(permissionIdSchema),
    grantedPermissions: z.array(permissionIdSchema),
    missingPermissions: z.array(permissionIdSchema),
    requestedPermissionDetails: z.array(permissionDefinitionSchema),
    executableTools: z.array(z.string()),
    blockedTools: z.array(z.string()),
    note: z.string().nullable(),
    requestAccessAvailable: z.boolean(),
    requestAccessLabel: z.string().nullable(),
    requestAccessUrl: z.string().nullable(),
  })
  .strict();

export interface ToolDescriptor {
  name: string;
  description: string;
  requiresPermissions: AgentPermissionId[];
  mocked?: boolean;
  displayLabel?: string;
}

export type AuthorizationMode = z.infer<typeof authorizationModeSchema>;
export type PermissionStatusResult = z.infer<typeof permissionStatusResultSchema>;
export type ToolPermissionStatus = z.infer<typeof toolPermissionStatusSchema>;

export function normalizeGrantedPermissions(
  permissions: Iterable<string>
): AgentPermissionId[] {
  return Array.from(new Set(Array.from(permissions))).filter(isPermissionId);
}

export function getRequiredPermissionsForActions(
  tools: ReadonlyArray<ToolDescriptor>
): AgentPermissionId[] {
  return Array.from(new Set(tools.flatMap((tool) => tool.requiresPermissions)));
}

export function canExecuteTool(
  tool: ToolDescriptor,
  grantedPermissions: ReadonlyArray<AgentPermissionId>
): boolean {
  return tool.requiresPermissions.every((permission) => grantedPermissions.includes(permission));
}

export function evaluatePermissionSet(input: {
  requestedPermissions: ReadonlyArray<AgentPermissionId>;
  grantedPermissions: ReadonlyArray<AgentPermissionId>;
  mode: AuthorizationMode;
  requestAccessUrl?: string | null;
  requestAccessLabel?: string | null;
  note?: string | null;
  tools?: ReadonlyArray<ToolDescriptor>;
}): PermissionStatusResult {
  const requestedPermissions = Array.from(new Set(input.requestedPermissions));
  const grantedPermissions = Array.from(
    new Set(
      input.grantedPermissions.filter((permission) => requestedPermissions.includes(permission))
    )
  );
  const missingPermissions = requestedPermissions.filter(
    (permission) => !grantedPermissions.includes(permission)
  );
  const tools = input.tools ?? [];

  return permissionStatusResultSchema.parse({
    mode: input.mode,
    requestedPermissions,
    grantedPermissions,
    missingPermissions,
    requestedPermissionDetails: requestedPermissions.map((permission) =>
      getPermissionDefinition(permission)
    ),
    executableTools: tools
      .filter((tool) => canExecuteTool(tool, grantedPermissions))
      .map((tool) => tool.name),
    blockedTools: tools
      .filter((tool) => !canExecuteTool(tool, grantedPermissions))
      .map((tool) => tool.name),
    note: input.note ?? null,
    requestAccessAvailable: Boolean(input.requestAccessUrl),
    requestAccessLabel: input.requestAccessLabel ?? null,
    requestAccessUrl: input.requestAccessUrl ?? null,
  });
}

export function getToolPermissionStatus(
  tool: ToolDescriptor,
  grantedPermissions: ReadonlyArray<AgentPermissionId>
): ToolPermissionStatus {
  const granted = tool.requiresPermissions.filter((permission) =>
    grantedPermissions.includes(permission)
  );
  const missing = tool.requiresPermissions.filter(
    (permission) => !grantedPermissions.includes(permission)
  );

  return toolPermissionStatusSchema.parse({
    toolName: tool.name,
    label: tool.displayLabel ?? tool.name,
    description: tool.description,
    requiresPermissions: tool.requiresPermissions,
    grantedPermissions: granted,
    missingPermissions: missing,
    status: !tool.requiresPermissions.length
      ? "not_required"
      : missing.length
        ? "blocked"
        : "available",
    mocked: Boolean(tool.mocked),
  });
}

export function toToolDescriptor(tool: {
  name: string;
  description: string;
  requiresPermissions: AgentPermissionId[];
  mocked?: boolean;
  displayLabel?: string;
}): ToolDescriptor {
  return {
    name: tool.name,
    description: tool.description,
    requiresPermissions: tool.requiresPermissions,
    mocked: tool.mocked,
    displayLabel: tool.displayLabel,
  };
}
