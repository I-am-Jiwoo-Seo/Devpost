import { NextResponse } from "next/server";

import { createSlackDemoWorkspace } from "@/lib/workspaces/create-slack-demo-workspace";

export const runtime = "nodejs";

export async function POST() {
  console.info("[slack-onboarding] demo onboarding started");

  try {
    const result = await createSlackDemoWorkspace();

    return NextResponse.json({
      boardId: result.workspace.slug || result.workspace.id,
      workspaceId: result.workspace.id,
      channelId: result.conversation.externalChannelId,
      syncResult: result.syncResult,
    });
  } catch (error) {
    console.error("[slack-onboarding] demo onboarding failed", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create the Slack demo workspace.",
      },
      { status: 500 }
    );
  }
}
