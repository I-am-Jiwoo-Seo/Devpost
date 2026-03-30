import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getCivicPermissionEnv, getOptionalCivicAuthEnv } from "@/lib/env";
import {
  evaluatePermissionSet,
  normalizeGrantedPermissions,
  type AuthorizationMode,
  type PermissionStatusResult,
} from "@/lib/permissions/policy";
import type { AgentPermissionId } from "@/lib/permissions/permissions";

export interface CivicPermissionLookup {
  mode: AuthorizationMode;
  user: CivicWorkflowUser | null;
  grantedPermissions: AgentPermissionId[];
  note: string | null;
  requestAccessUrl: string | null;
  requestAccessLabel: string | null;
}

export async function getAuthorizationMode(
  user?: CivicWorkflowUser | null
): Promise<AuthorizationMode> {
  const resolvedUser = user === undefined ? await getOptionalCivicWorkflowUser() : user;
  const civicAuth = getOptionalCivicAuthEnv();

  if (!civicAuth) {
    return "disabled";
  }

  if (!resolvedUser) {
    return "unauthenticated";
  }

  const permissionEnv = getCivicPermissionEnv();
  return permissionEnv.CIVIC_PERMISSION_MODE === "civic_live"
    ? "civic_live"
    : "dev_fallback";
}

export async function getUserGrantedPermissions(
  user?: CivicWorkflowUser | null
): Promise<CivicPermissionLookup> {
  const resolvedUser = user === undefined ? await getOptionalCivicWorkflowUser() : user;
  const civicAuth = getOptionalCivicAuthEnv();

  if (!civicAuth) {
    return {
      mode: "disabled",
      user: resolvedUser ?? null,
      grantedPermissions: [],
      note: "Civic auth is not configured in this environment, so sensitive agent actions stay blocked.",
      requestAccessUrl: null,
      requestAccessLabel: null,
    };
  }

  if (!resolvedUser) {
    return {
      mode: "unauthenticated",
      user: null,
      grantedPermissions: [],
      note: "Sign in with Civic to inspect or grant scoped agent permissions.",
      requestAccessUrl: null,
      requestAccessLabel: "Sign in with Civic",
    };
  }

  const permissionEnv = getCivicPermissionEnv();

  if (permissionEnv.CIVIC_PERMISSION_MODE === "civic_live") {
    return {
      mode: "civic_live",
      user: resolvedUser,
      grantedPermissions: [],
      note:
        "Live Civic authorization lookup is not configured yet in this repo. Set a permission request URL or switch to dev fallback for local testing.",
      requestAccessUrl: permissionEnv.CIVIC_PERMISSION_REQUEST_URL,
      requestAccessLabel: permissionEnv.CIVIC_PERMISSION_REQUEST_URL
        ? "Grant access with Civic"
        : null,
    };
  }

  return {
    mode: "dev_fallback",
    user: resolvedUser,
    grantedPermissions: normalizeGrantedPermissions(
      permissionEnv.CIVIC_DEV_GRANTED_PERMISSIONS
    ),
    note:
      "Using dev fallback permissions from CIVIC_DEV_GRANTED_PERMISSIONS. This is safe for local testing only and does not represent production authorization.",
    requestAccessUrl: permissionEnv.CIVIC_PERMISSION_REQUEST_URL,
    requestAccessLabel: permissionEnv.CIVIC_PERMISSION_REQUEST_URL
      ? "Grant access with Civic"
      : null,
  };
}

export async function getPermissionStatus(
  requestedPermissions: ReadonlyArray<AgentPermissionId>,
  user?: CivicWorkflowUser | null,
  tools?: Parameters<typeof evaluatePermissionSet>[0]["tools"]
): Promise<PermissionStatusResult> {
  const lookup = await getUserGrantedPermissions(user);

  return evaluatePermissionSet({
    requestedPermissions,
    grantedPermissions: lookup.grantedPermissions,
    mode: lookup.mode,
    note: lookup.note,
    requestAccessUrl: lookup.requestAccessUrl,
    requestAccessLabel: lookup.requestAccessLabel,
    tools,
  });
}
