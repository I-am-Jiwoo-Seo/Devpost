import { NextRequest, NextResponse } from "next/server";

import { logProviderAction } from "@/lib/audit/logging";
import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { buildGoogleOAuthAuthorizeUrl } from "@/lib/google/oauth";
import { setGoogleOAuthState } from "@/lib/google/oauth-session";
import { permissionIds, type AgentPermissionId } from "@/lib/permissions/permissions";

export const runtime = "nodejs";

function parseRequestedPermissions(raw: string | null): AgentPermissionId[] {
  if (!raw) {
    return [
      "google.calendar.create_event",
      "gmail.compose_draft",
      "gmail.send_email",
    ];
  }

  return raw
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is AgentPermissionId =>
      (permissionIds as readonly string[]).includes(value)
    );
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireCivicWorkflowUser();
    const returnTo =
      request.nextUrl.searchParams.get("returnTo")?.trim() || "/boards";
    const permissions = parseRequestedPermissions(
      request.nextUrl.searchParams.get("permissions")
    );
    const state = crypto.randomUUID();
    const authorizeUrl = buildGoogleOAuthAuthorizeUrl({ permissions, state });
    const response = NextResponse.redirect(authorizeUrl);

    setGoogleOAuthState(response, { state, returnTo, permissions });
    logProviderAction("google_oauth_start", {
      actorId: user.id,
      permissions,
      returnTo,
    });

    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Google OAuth could not be started.";
    const redirectUrl = new URL("/boards", request.url);
    redirectUrl.searchParams.set("error", "google_oauth_start_failed");
    redirectUrl.searchParams.set("error_detail", message.slice(0, 240));
    logProviderAction(
      "google_oauth_start_failed",
      {
        message,
      },
      "warn"
    );
    return NextResponse.redirect(redirectUrl);
  }
}
