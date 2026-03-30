import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { fetchGuildChannels } from "@/lib/discord/client";
import { listDiscordUserGuilds } from "@/lib/discord/oauth";
import {
  applyDiscordOAuthSession,
  resolveDiscordOAuthAccessToken,
} from "@/lib/discord/oauth-session";

export const runtime = "nodejs";

interface GuildChannelsRouteContext {
  params: Promise<{
    guildId: string;
  }>;
}

export async function GET(_request: Request, context: GuildChannelsRouteContext) {
  const { guildId } = await context.params;
  const cookieStore = await cookies();
  const session = await resolveDiscordOAuthAccessToken(cookieStore);

  if (!session) {
    return NextResponse.json(
      { error: "Discord onboarding requires connecting a Discord account first." },
      { status: 401 }
    );
  }

  const guilds = await listDiscordUserGuilds(session.accessToken);
  const isMember = guilds.some((guild) => guild.externalGuildId === guildId);

  if (!isMember) {
    return NextResponse.json(
      { error: "The connected Discord account cannot access that server." },
      { status: 403 }
    );
  }

  try {
    const channels = await fetchGuildChannels(guildId);
    const response = NextResponse.json({ channels });

    if (session.refreshedTokens) {
      applyDiscordOAuthSession(response, session.refreshedTokens);
    }

    console.info(
      `[discord-onboarding] channels loaded guild=${guildId} count=${channels.length}`
    );

    return response;
  } catch (error) {
    const response = NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "The bot could not load channels for that server.",
      },
      { status: 502 }
    );

    if (session.refreshedTokens) {
      applyDiscordOAuthSession(response, session.refreshedTokens);
    }

    return response;
  }
}
