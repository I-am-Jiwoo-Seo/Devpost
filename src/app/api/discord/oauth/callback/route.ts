import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { exchangeDiscordOAuthCode } from "@/lib/discord/oauth";
import {
  applyDiscordOAuthSession,
  clearDiscordInstallState,
  clearDiscordOAuthState,
  readDiscordInstallState,
  readDiscordOAuthState,
} from "@/lib/discord/oauth-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const error = request.nextUrl.searchParams.get("error");
  const oauthState = readDiscordOAuthState(cookieStore);
  const installState = readDiscordInstallState(cookieStore);

  console.info("[discord-onboarding] callback received");

  if (returnedState && installState.state && returnedState === installState.state) {
    const redirectUrl = new URL(installState.returnTo, request.url);

    if (installState.guildId) {
      redirectUrl.searchParams.set("guildId", installState.guildId);
      redirectUrl.searchParams.set("installedGuildId", installState.guildId);
    }

    if (error) {
      redirectUrl.searchParams.set("error", "discord_install_interrupted");
    } else {
      redirectUrl.searchParams.set("install", "success");
    }

    const response = NextResponse.redirect(redirectUrl);
    clearDiscordInstallState(response);
    return response;
  }

  const { state, returnTo } = oauthState;

  if (error) {
    const response = NextResponse.redirect(
      new URL(`/boards/new?error=${encodeURIComponent(error)}`, request.url)
    );
    clearDiscordOAuthState(response);
    clearDiscordInstallState(response);
    return response;
  }

  if (!code || !state || !returnedState || state !== returnedState) {
    const response = NextResponse.redirect(
      new URL("/boards/new?error=discord_oauth_state_mismatch", request.url)
    );
    clearDiscordOAuthState(response);
    clearDiscordInstallState(response);
    return response;
  }

  try {
    const tokens = await exchangeDiscordOAuthCode(code);
    const response = NextResponse.redirect(new URL(returnTo, request.url));
    applyDiscordOAuthSession(response, tokens);
    clearDiscordOAuthState(response);
    clearDiscordInstallState(response);
    return response;
  } catch (error) {
    console.error("[discord-onboarding] token exchange failed", error);

    const redirectUrl = new URL("/boards/new?error=discord_oauth_exchange_failed", request.url);

    if (error instanceof Error && error.message) {
      redirectUrl.searchParams.set(
        "error_detail",
        error.message.slice(0, 240)
      );
    }

    const response = NextResponse.redirect(redirectUrl);
    clearDiscordOAuthState(response);
    clearDiscordInstallState(response);
    return response;
  }
}
