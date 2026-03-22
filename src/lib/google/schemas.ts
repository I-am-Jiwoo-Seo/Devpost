import { z } from "zod";

import { permissionIdSchema } from "@/lib/permissions/permissions";

export const googleConnectionModeSchema = z.enum([
  "configured",
  "not_configured",
  "unauthenticated",
  "disconnected",
]);

export const googleCapabilityStatusSchema = z
  .object({
    permissionId: permissionIdSchema,
    requiredScopes: z.array(z.string()),
    grantedScopes: z.array(z.string()),
    missingScopes: z.array(z.string()),
    ready: z.boolean(),
    reason: z.enum([
      "ready",
      "not_configured",
      "unauthenticated",
      "missing_connection",
      "missing_scope",
    ]),
  })
  .strict();

export const googleConnectionStatusSchema = z
  .object({
    mode: googleConnectionModeSchema,
    configured: z.boolean(),
    connected: z.boolean(),
    tokenReady: z.boolean(),
    tokenStatus: z.enum(["ready", "refreshable", "reauth_required", "unknown"]),
    email: z.string().nullable(),
    subject: z.string().nullable(),
    grantedScopes: z.array(z.string()),
    requestedScopes: z.array(z.string()),
    missingScopes: z.array(z.string()),
    hasRefreshToken: z.boolean(),
    note: z.string().nullable(),
    connectUrl: z.string().nullable(),
    connectLabel: z.string().nullable(),
    capabilities: z.array(googleCapabilityStatusSchema),
  })
  .strict();

export type GoogleConnectionStatus = z.infer<typeof googleConnectionStatusSchema>;
export type GoogleCapabilityStatus = z.infer<typeof googleCapabilityStatusSchema>;
