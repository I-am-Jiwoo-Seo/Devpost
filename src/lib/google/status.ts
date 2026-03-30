import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getOptionalGoogleOAuthEnv } from "@/lib/env";
import { getGoogleTokenReadiness } from "@/lib/google/client";
import {
  getGoogleScopeForPermission,
  getGoogleScopesForPermissions,
  normalizeGoogleScopes,
} from "@/lib/google/scopes";
import {
  googleConnectionStatusSchema,
  type GoogleCapabilityStatus,
  type GoogleConnectionStatus,
} from "@/lib/google/schemas";
import { getGoogleAccountConnectionByCivicUserId } from "@/lib/repositories/google-accounts";
import type { AgentPermissionId } from "@/lib/permissions/permissions";

function buildCapabilities(
  permissions: ReadonlyArray<AgentPermissionId>,
  grantedScopes: ReadonlyArray<string>,
  mode: GoogleConnectionStatus["mode"],
  tokenReady = true
): GoogleCapabilityStatus[] {
  return permissions.map((permissionId) => {
    const requiredScopes = [getGoogleScopeForPermission(permissionId)];
    const granted = requiredScopes.filter((scope) => grantedScopes.includes(scope));
    const missing = requiredScopes.filter((scope) => !granted.includes(scope));

    return {
      permissionId,
      requiredScopes,
      grantedScopes: granted,
      missingScopes: missing,
      ready: mode === "configured" && tokenReady && !missing.length,
      reason:
        mode === "not_configured"
          ? "not_configured"
          : mode === "unauthenticated"
            ? "unauthenticated"
            : mode === "disconnected"
              ? "missing_connection"
              : !tokenReady
                ? "missing_connection"
              : missing.length
                ? "missing_scope"
                : "ready",
    };
  });
}

export async function getGoogleConnectionStatus(
  user: CivicWorkflowUser | null,
  options?: {
    requestedPermissions?: ReadonlyArray<AgentPermissionId>;
    returnTo?: string | null;
  }
): Promise<GoogleConnectionStatus> {
  const requestedPermissions = Array.from(
    new Set(options?.requestedPermissions ?? [])
  );
  const requestedScopes = getGoogleScopesForPermissions(requestedPermissions);
  const requestedPermissionQuery = requestedPermissions.join(",");
  const returnTo = options?.returnTo ?? "/boards";
  const hasRequestedPermissions = requestedPermissions.length > 0;
  const googleEnv = getOptionalGoogleOAuthEnv();

  if (!googleEnv) {
    return googleConnectionStatusSchema.parse({
      mode: "not_configured",
      configured: false,
      connected: false,
      tokenReady: false,
      tokenStatus: "unknown",
      email: null,
      subject: null,
      grantedScopes: [],
      requestedScopes,
      missingScopes: requestedScopes,
      hasRefreshToken: false,
      note: hasRequestedPermissions
        ? "Google OAuth is not configured in this environment."
        : "No Google action is currently required for this meeting plan.",
      connectUrl: null,
      connectLabel: null,
      capabilities: buildCapabilities(requestedPermissions, [], "not_configured"),
    });
  }

  if (!user) {
    return googleConnectionStatusSchema.parse({
      mode: "unauthenticated",
      configured: true,
      connected: false,
      tokenReady: false,
      tokenStatus: "unknown",
      email: null,
      subject: null,
      grantedScopes: [],
      requestedScopes,
      missingScopes: requestedScopes,
      hasRefreshToken: false,
      note: hasRequestedPermissions
        ? "Sign in with Civic before connecting Google for agent execution."
        : "No Google action is currently required for this meeting plan.",
      connectUrl: null,
      connectLabel: "Sign in with Civic",
      capabilities: buildCapabilities(requestedPermissions, [], "unauthenticated"),
    });
  }

  const connection = await getGoogleAccountConnectionByCivicUserId(user.id);

  if (!connection) {
    const connectPermissions = hasRequestedPermissions
      ? requestedPermissions
      : [
          "google.calendar.create_event",
          "gmail.compose_draft",
          "gmail.send_email",
        ];
    const connectUrl = hasRequestedPermissions
      ? `/api/google/oauth/start?permissions=${encodeURIComponent(
          connectPermissions.join(",")
        )}&returnTo=${encodeURIComponent(returnTo)}`
      : null;

    return googleConnectionStatusSchema.parse({
      mode: "disconnected",
      configured: true,
      connected: false,
      tokenReady: false,
      tokenStatus: "unknown",
      email: null,
      subject: null,
      grantedScopes: [],
      requestedScopes,
      missingScopes: requestedScopes,
      hasRefreshToken: false,
      note: hasRequestedPermissions
        ? "Connect a Google account before the agent can create Calendar events or Gmail drafts."
        : "No Google action is currently required for this meeting plan.",
      connectUrl,
      connectLabel: connectUrl ? "Connect Google account" : null,
      capabilities: buildCapabilities(requestedPermissions, [], "disconnected"),
    });
  }

  const grantedScopes = normalizeGoogleScopes(connection.grantedScopes);
  const missingScopes = requestedScopes.filter(
    (scope) => !grantedScopes.includes(scope)
  );
  const tokenReadiness = getGoogleTokenReadiness(connection);
  const reconnectUrl = missingScopes.length
    ? `/api/google/oauth/start?permissions=${encodeURIComponent(
        requestedPermissionQuery
      )}&returnTo=${encodeURIComponent(returnTo)}`
    : !tokenReadiness.tokenReady
      ? `/api/google/oauth/start?permissions=${encodeURIComponent(
          requestedPermissions.length
            ? requestedPermissionQuery
            : [
                "google.calendar.create_event",
                "gmail.compose_draft",
                "gmail.send_email",
              ].join(",")
        )}&returnTo=${encodeURIComponent(returnTo)}`
      : null;

  return googleConnectionStatusSchema.parse({
    mode: "configured",
    configured: true,
    connected: true,
    tokenReady: tokenReadiness.tokenReady,
    tokenStatus: tokenReadiness.tokenStatus,
    email: connection.googleEmail,
    subject: connection.googleSubject,
    grantedScopes,
    requestedScopes,
    missingScopes,
    hasRefreshToken: Boolean(connection.encryptedRefreshToken),
    note: !tokenReadiness.tokenReady
      ? tokenReadiness.note
      : missingScopes.length
        ? "Google is connected, but one or more required Google scopes still need to be granted."
        : hasRequestedPermissions
          ? "Google account is connected and ready for the requested agent actions."
          : "No Google action is currently required for this meeting plan.",
    connectUrl: reconnectUrl,
    connectLabel: reconnectUrl
      ? tokenReadiness.tokenReady
        ? "Authorize additional Google scopes"
        : "Reconnect Google account"
      : null,
      capabilities: buildCapabilities(
        requestedPermissions,
        grantedScopes,
        "configured",
        tokenReadiness.tokenReady
      ),
  });
}

export async function getGoogleCapabilities(
  user: CivicWorkflowUser | null,
  requestedPermissions: ReadonlyArray<AgentPermissionId>
) {
  const status = await getGoogleConnectionStatus(user, { requestedPermissions });
  return status.capabilities;
}

export async function isGoogleReadyForPermission(
  permissionId: AgentPermissionId,
  user: CivicWorkflowUser | null
): Promise<boolean> {
  const capabilities = await getGoogleCapabilities(user, [permissionId]);
  return capabilities[0]?.ready ?? false;
}
