import { NextRequest, NextResponse } from "next/server";

import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getGoogleConnectionStatus } from "@/lib/google/status";
import { permissionIds, type AgentPermissionId } from "@/lib/permissions/permissions";

export const runtime = "nodejs";

function parsePermissions(raw: string | null): AgentPermissionId[] {
  if (!raw) {
    return [];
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
    const civicUser = await getOptionalCivicWorkflowUser();
    const permissions = parsePermissions(
      request.nextUrl.searchParams.get("permissions")
    );
    const returnTo = request.nextUrl.searchParams.get("returnTo");
    const status = await getGoogleConnectionStatus(civicUser, {
      requestedPermissions: permissions,
      returnTo,
    });

    return NextResponse.json(status);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load Google status.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
