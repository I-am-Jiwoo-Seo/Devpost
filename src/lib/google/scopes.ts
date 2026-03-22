import type { AgentPermissionId } from "@/lib/permissions/permissions";

export const GOOGLE_BASE_SCOPES = ["openid", "email", "profile"] as const;

export const GOOGLE_SCOPE_BY_PERMISSION = {
  "google.calendar.create_event":
    "https://www.googleapis.com/auth/calendar.events",
  "google.calendar.read_availability":
    "https://www.googleapis.com/auth/calendar.events.freebusy",
  "gmail.compose_draft": "https://www.googleapis.com/auth/gmail.compose",
  "gmail.send_email": "https://www.googleapis.com/auth/gmail.send",
} as const satisfies Record<AgentPermissionId, string>;

export type GoogleScope = (typeof GOOGLE_SCOPE_BY_PERMISSION)[AgentPermissionId];

export function getGoogleScopeForPermission(
  permissionId: AgentPermissionId
): GoogleScope {
  return GOOGLE_SCOPE_BY_PERMISSION[permissionId];
}

export function getGoogleScopesForPermissions(
  permissionIds: ReadonlyArray<AgentPermissionId>
): string[] {
  if (!permissionIds.length) {
    return [];
  }

  return Array.from(
    new Set([
      ...GOOGLE_BASE_SCOPES,
      ...permissionIds.map((permissionId) => getGoogleScopeForPermission(permissionId)),
    ])
  );
}

export function normalizeGoogleScopes(scopes: ReadonlyArray<string>): string[] {
  return Array.from(new Set(scopes.map((scope) => scope.trim()).filter(Boolean)));
}
