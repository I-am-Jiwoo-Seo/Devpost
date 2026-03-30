import { NextRequest, NextResponse } from "next/server";

import { buildDiscordGuildInstallUrl } from "@/lib/discord/oauth";
import { setDiscordInstallState } from "@/lib/discord/oauth-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const guildId = request.nextUrl.searchParams.get("guildId")?.trim();
  const returnTo = request.nextUrl.searchParams.get("returnTo") ?? "/boards/new";

  if (!guildId) {
    return NextResponse.redirect(
      new URL("/boards/new?error=discord_install_missing_guild", request.url)
    );
  }

  const state = crypto.randomUUID();
  const installUrl = buildDiscordGuildInstallUrl({
    state,
    guildId,
  });
  const response = NextResponse.redirect(installUrl);

  setDiscordInstallState(response, {
    state,
    guildId,
    returnTo,
  });

  console.info(`[discord-onboarding] install URL generated guild=${guildId}`);

  return response;
}
