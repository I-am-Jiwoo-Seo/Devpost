import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { syncWorkspaceDiscordHistory, DiscordApiError } from "@/lib/discord/sync-workspace-history";
import { getWorkspaceByRouteKey } from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const syncRequestSchema = z
  .object({
    boardId: z.string().trim().min(1).optional(),
    workspaceSlug: z.string().trim().min(1).optional(),
    channelId: z.string().trim().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .refine((value) => Boolean(value.boardId || value.workspaceSlug), {
    message: "boardId or workspaceSlug is required.",
    path: ["boardId"],
  });

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const payload = syncRequestSchema.parse(await request.json());
    const boardId = payload.boardId ?? payload.workspaceSlug;

    if (!boardId) {
      return NextResponse.json({ error: "boardId or workspaceSlug is required." }, { status: 400 });
    }

    const supabase = createSupabaseServerClient();
    const workspace = await getWorkspaceByRouteKey(boardId, supabase);

    if (!workspace) {
      return NextResponse.json(
        { error: `Workspace ${boardId} was not found.` },
        { status: 404 }
      );
    }

    const result = await syncWorkspaceDiscordHistory(workspace, {
      channelIds: payload.channelId ? [payload.channelId] : undefined,
      pageSize: payload.limit,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid Discord sync request.",
          issues: error.flatten(),
        },
        { status: 400 }
      );
    }

    if (error instanceof DiscordApiError) {
      const status = error.status === 400 || error.status === 404 ? error.status : 502;
      return NextResponse.json({ error: error.message }, { status });
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Discord sync failed for an unknown reason." },
      { status: 500 }
    );
  }
}
