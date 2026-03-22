import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { listDiscordUserGuilds } from "@/lib/discord/oauth";
import {
  applyDiscordOAuthSession,
  resolveDiscordOAuthAccessToken,
} from "@/lib/discord/oauth-session";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  const session = await resolveDiscordOAuthAccessToken(cookieStore);

  if (!session) {
    return NextResponse.json(
      { error: "Discord onboarding requires connecting a Discord account first." },
      { status: 401 }
    );
  }

  const guilds = await listDiscordUserGuilds(session.accessToken);
  const response = NextResponse.json({ guilds });

  if (session.refreshedTokens) {
    applyDiscordOAuthSession(response, session.refreshedTokens);
  }

  console.info(`[discord-onboarding] guilds loaded count=${guilds.length}`);

  return response;
}
