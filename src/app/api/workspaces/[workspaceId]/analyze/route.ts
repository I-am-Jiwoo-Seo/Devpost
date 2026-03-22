import { NextRequest, NextResponse } from "next/server";

import { analyzeWorkspace } from "@/lib/ai/analyze-workspace";
import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";

export const runtime = "nodejs";

interface AnalyzeRouteContext {
  params: Promise<{
    workspaceId: string;
  }>;
}

export async function POST(_request: NextRequest, context: AnalyzeRouteContext) {
  const { workspaceId } = await context.params;
  const body = await _request.json().catch(() => null);
  const civicUser = await getOptionalCivicWorkflowUser().catch(() => null);
  const currentUserName =
    civicUser?.displayName ??
    (body && typeof body === "object" && typeof (body as { currentUserName?: unknown }).currentUserName === "string"
      ? (body as { currentUserName: string }).currentUserName
      : null);
  const currentUserAliases =
    civicUser?.aliases ??
    (body &&
    typeof body === "object" &&
    Array.isArray((body as { currentUserAliases?: unknown[] }).currentUserAliases)
      ? (body as { currentUserAliases: unknown[] }).currentUserAliases.filter(
          (entry): entry is string => typeof entry === "string"
        )
      : null);

  try {
    const result = await analyzeWorkspace(workspaceId, {
      civicUser,
      currentUserName,
      currentUserAliases,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown analysis failure";
    const status = message.includes("already in progress")
      ? 409
      : message.includes("was not found")
        ? 404
        : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
