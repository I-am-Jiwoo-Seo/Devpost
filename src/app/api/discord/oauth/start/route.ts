import { NextRequest, NextResponse } from "next/server";

import { buildDiscordOAuthAuthorizeUrl } from "@/lib/discord/oauth";
import { setDiscordOAuthState } from "@/lib/discord/oauth-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const state = crypto.randomUUID();
  const returnTo = request.nextUrl.searchParams.get("returnTo") ?? "/boards/new";
  const authorizeUrl = buildDiscordOAuthAuthorizeUrl(state);
  const response = NextResponse.redirect(authorizeUrl);

  setDiscordOAuthState(response, state, returnTo);
  console.info("[discord-onboarding] oauth started");

  return response;
}
