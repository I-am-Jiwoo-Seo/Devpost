import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { generateBoardContextSummary } from "@/lib/ai/context-summary";
import {
  boardPermissionPolicySchema,
  normalizeBoardPermissionPolicy,
  resolveBoardPermissionRuntime,
} from "@/lib/boards/permission-policy";
import { getOptionalCivicMcpEnv } from "@/lib/env";
import {
  getWorkspaceContextByWorkspaceId,
  upsertWorkspaceContext,
} from "@/lib/repositories/context";
import { getWorkspaceByRouteKey } from "@/lib/repositories/workspaces";

export const runtime = "nodejs";

const requestSchema = z
  .object({
    projectOverview: z.string().default("").transform((value) => value.trim()),
    sensitivity: z.enum(["Low", "Balanced", "High"]).default("Balanced"),
    autoGroupRelatedDiscussion: z.boolean().default(true),
    suggestActionsAutomatically: z.boolean().default(true),
    permissionPolicy: boardPermissionPolicySchema,
  })
  .strict();

interface WorkspaceContextRouteProps {
  params: Promise<{
    workspaceId: string;
  }>;
}

export async function GET(
  _request: NextRequest,
  { params }: WorkspaceContextRouteProps
) {
  const { workspaceId: routeKey } = await params;
  const workspace = await getWorkspaceByRouteKey(routeKey);

  if (!workspace) {
    return NextResponse.json({ error: "Board not found." }, { status: 404 });
  }

  const context = await getWorkspaceContextByWorkspaceId(workspace.id);
  const civicMcpEnv = getOptionalCivicMcpEnv();
  const permissionPolicy = normalizeBoardPermissionPolicy(context?.permissionPolicy);

  return NextResponse.json({
    workspaceId: workspace.id,
    projectOverview: context?.projectOverview ?? "",
    contextSummary: context?.contextSummary ?? null,
    contextSummaryUpdatedAt: context?.contextSummaryUpdatedAt ?? null,
    sensitivity: context?.sensitivity ?? "Balanced",
    autoGroupRelatedDiscussion: context?.autoGroupRelatedDiscussion ?? true,
    suggestActionsAutomatically: context?.suggestActionsAutomatically ?? true,
    permissionPolicy,
    permissionRuntime: resolveBoardPermissionRuntime({
      policy: permissionPolicy,
      globalMcpUrl: civicMcpEnv.CIVIC_MCP_URL,
      hasCivicToken: Boolean(civicMcpEnv.CIVIC_TOKEN),
    }),
  });
}

export async function POST(
  request: NextRequest,
  { params }: WorkspaceContextRouteProps
) {
  try {
    const { workspaceId: routeKey } = await params;
    const workspace = await getWorkspaceByRouteKey(routeKey);

    if (!workspace) {
      return NextResponse.json({ error: "Board not found." }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => ({}));
    const input = requestSchema.parse(rawBody);
    const existing = await getWorkspaceContextByWorkspaceId(workspace.id);
    let contextSummary = existing?.contextSummary ?? null;
    let contextSummaryUpdatedAt = existing?.contextSummaryUpdatedAt ?? null;
    let summaryWarning: string | null = null;

    if (!input.projectOverview) {
      contextSummary = null;
      contextSummaryUpdatedAt = null;
    } else {
      try {
        const generated = await generateBoardContextSummary({
          boardName: workspace.name,
          context: input.projectOverview,
        });
        contextSummary = generated.markdown;
        contextSummaryUpdatedAt = new Date().toISOString();
      } catch (error) {
        console.warn(
          `[context] Failed to generate board context summary for workspace ${workspace.id}:`,
          error
        );
        summaryWarning =
          "Context saved, but AI understanding could not be refreshed this time.";
      }
    }

    const saved = await upsertWorkspaceContext({
      workspaceId: workspace.id,
      projectOverview: input.projectOverview,
      contextSummary,
      contextSummaryUpdatedAt,
      sensitivity: input.sensitivity,
      autoGroupRelatedDiscussion: input.autoGroupRelatedDiscussion,
      suggestActionsAutomatically: input.suggestActionsAutomatically,
      permissionPolicy: input.permissionPolicy,
    });
    const civicMcpEnv = getOptionalCivicMcpEnv();
    const permissionPolicy = normalizeBoardPermissionPolicy(saved.permissionPolicy);

    return NextResponse.json({
      workspaceId: workspace.id,
      projectOverview: saved.projectOverview,
      contextSummary: saved.contextSummary,
      contextSummaryUpdatedAt: saved.contextSummaryUpdatedAt,
      sensitivity: saved.sensitivity,
      autoGroupRelatedDiscussion: saved.autoGroupRelatedDiscussion,
      suggestActionsAutomatically: saved.suggestActionsAutomatically,
      summaryWarning,
      permissionPolicy,
      permissionRuntime: resolveBoardPermissionRuntime({
        policy: permissionPolicy,
        globalMcpUrl: civicMcpEnv.CIVIC_MCP_URL,
        hasCivicToken: Boolean(civicMcpEnv.CIVIC_TOKEN),
      }),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save board context.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
