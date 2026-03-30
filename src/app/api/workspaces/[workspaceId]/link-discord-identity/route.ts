import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { linkCivicUserToWorkspaceDiscordIdentity } from "@/lib/discord/link-discord-identity";
import {
  applyDiscordOAuthSession,
  resolveDiscordOAuthAccessToken,
} from "@/lib/discord/oauth-session";
import { getWorkspaceByRouteKey } from "@/lib/repositories/workspaces";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

interface WorkspaceIdentityLinkRouteContext {
  params: Promise<{
    workspaceId: string;
  }>;
}

export async function POST(
  _request: Request,
  context: WorkspaceIdentityLinkRouteContext
) {
  const { workspaceId } = await context.params;
  const cookieStore = await cookies();
  const session = await resolveDiscordOAuthAccessToken(cookieStore);

  if (!session) {
    return NextResponse.json(
      { error: "Connect Discord before linking your workspace identity." },
      { status: 401 }
    );
  }

  try {
    const civicUser = await requireCivicWorkflowUser();
    const supabase = createSupabaseServerClient();
    const workspace = await getWorkspaceByRouteKey(workspaceId, supabase);

    if (!workspace) {
      return NextResponse.json(
        { error: `Workspace ${workspaceId} was not found.` },
        { status: 404 }
      );
    }

    const identityLink = await linkCivicUserToWorkspaceDiscordIdentity(
      workspace,
      civicUser,
      session.accessToken,
      supabase
    );

    const response = NextResponse.json({
      linked: true,
      workspaceId: workspace.id,
      discordUserId: identityLink.externalDiscordUserId,
      discordDisplayName: identityLink.discordDisplayName,
    });

    if (session.refreshedTokens) {
      applyDiscordOAuthSession(response, session.refreshedTokens);
    }

    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to link Discord identity.";
    const status = message.includes("[auth]") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
