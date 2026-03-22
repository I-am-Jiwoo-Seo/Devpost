import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { linkCivicUserToWorkspaceDiscordIdentity } from "@/lib/discord/link-discord-identity";
import { listDiscordUserGuilds } from "@/lib/discord/oauth";
import {
  applyDiscordOAuthSession,
  resolveDiscordOAuthAccessToken,
} from "@/lib/discord/oauth-session";
import { createDiscordWorkspace } from "@/lib/workspaces/create-discord-workspace";

export const runtime = "nodejs";

function getPayload(value: unknown): { guildId: string; channelIds: string[] } | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const guildId =
    typeof (value as { guildId?: unknown }).guildId === "string"
      ? (value as { guildId: string }).guildId.trim()
      : "";
  const channelIds = Array.isArray((value as { channelIds?: unknown[] }).channelIds)
    ? (value as { channelIds: unknown[] }).channelIds
        .filter((entry): entry is string => typeof entry === "string")
        .map((entry) => entry.trim())
        .filter(Boolean)
    : [];

  if (!guildId || !channelIds.length) {
    return null;
  }

  return {
    guildId,
    channelIds: Array.from(new Set(channelIds)),
  };
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const session = await resolveDiscordOAuthAccessToken(cookieStore);
  const civicUser = await getOptionalCivicWorkflowUser().catch(() => null);

  if (!session) {
    return NextResponse.json(
      { error: "Connect a Discord account before creating a workspace." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const payload = getPayload(body);

  if (!payload) {
    return NextResponse.json(
      { error: "Provide a Discord server and at least one channel." },
      { status: 400 }
    );
  }

  const guilds = await listDiscordUserGuilds(session.accessToken);
  const guild = guilds.find((entry) => entry.externalGuildId === payload.guildId);

  if (!guild) {
    const response = NextResponse.json(
      { error: "The connected Discord account cannot access that server." },
      { status: 403 }
    );

    if (session.refreshedTokens) {
      applyDiscordOAuthSession(response, session.refreshedTokens);
    }

    return response;
  }

  console.info(
    `[discord-onboarding] onboarding started guild=${payload.guildId} channels=${payload.channelIds.length}`
  );

  try {
    const result = await createDiscordWorkspace({
      guild,
      selectedChannelIds: payload.channelIds,
    });

    if (civicUser) {
      await linkCivicUserToWorkspaceDiscordIdentity(
        result.workspace,
        civicUser,
        session.accessToken
      );
    }

    const response = NextResponse.json({
      boardId: result.workspace.slug || result.workspace.id,
      workspaceId: result.workspace.id,
      syncResult: result.syncResult,
    });

    if (session.refreshedTokens) {
      applyDiscordOAuthSession(response, session.refreshedTokens);
    }

    return response;
  } catch (error) {
    console.error("[discord-onboarding] onboarding failed", error);

    const response = NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create a Discord workspace.",
      },
      { status: 500 }
    );

    if (session.refreshedTokens) {
      applyDiscordOAuthSession(response, session.refreshedTokens);
    }

    return response;
  }
}
