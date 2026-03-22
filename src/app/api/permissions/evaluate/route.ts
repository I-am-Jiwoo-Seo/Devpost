import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getPermissionStatus } from "@/lib/civic/permissions";
import { getMeetingActionTool, type MeetingActionToolName } from "@/lib/agents/tools/registry";
import {
  getRequiredPermissionsForActions,
  toToolDescriptor,
  permissionStatusResultSchema,
} from "@/lib/permissions/policy";
import { isPermissionId } from "@/lib/permissions/permissions";

export const runtime = "nodejs";

const requestSchema = z
  .object({
    permissions: z.array(z.string()).optional(),
    tools: z.array(z.enum(["createCalendarEvent", "draftAgendaEmail", "sendAgendaEmail"]))
      .optional(),
  })
  .strict();

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const input = requestSchema.parse(rawBody);
    const civicUser = await getOptionalCivicWorkflowUser().catch(() => null);

    const tools = (input.tools ?? []).map((toolName: MeetingActionToolName) =>
      toToolDescriptor(getMeetingActionTool(toolName))
    );
    const requestedPermissions = Array.from(
      new Set([
        ...((input.permissions ?? []).filter(isPermissionId)),
        ...getRequiredPermissionsForActions(tools),
      ])
    );

    const status = await getPermissionStatus(requestedPermissions, civicUser, tools);

    return NextResponse.json(permissionStatusResultSchema.parse(status));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown permission evaluation failure";
    console.error("[permissions] evaluate failed", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}


