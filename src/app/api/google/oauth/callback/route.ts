import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { logProviderAction } from "@/lib/audit/logging";
import { requireCivicWorkflowUser } from "@/lib/auth/get-current-user";
import {
  exchangeGoogleOAuthCode,
  fetchGoogleProfile,
  persistGoogleOAuthConnection,
} from "@/lib/google/oauth";
import {
  clearGoogleOAuthState,
  readGoogleOAuthState,
} from "@/lib/google/oauth-session";
import { mapOAuthErrorToAppError } from "@/lib/providers/errors";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const error = request.nextUrl.searchParams.get("error");
  const oauthState = readGoogleOAuthState(cookieStore);

  logProviderAction("google_oauth_callback_received", {});

  if (error) {
    const redirectUrl = new URL(oauthState.returnTo, request.url);
    redirectUrl.searchParams.set("error", "google_oauth_interrupted");
    const response = NextResponse.redirect(redirectUrl);
    clearGoogleOAuthState(response);
    return response;
  }

  if (!code || !oauthState.state || !returnedState || oauthState.state !== returnedState) {
    const stateError = mapOAuthErrorToAppError(
      "oauth_invalid_state",
      "[google-oauth] OAuth state validation failed."
    );
    const redirectUrl = new URL(oauthState.returnTo, request.url);
    redirectUrl.searchParams.set("error", "google_oauth_state_mismatch");
    redirectUrl.searchParams.set("error_detail", stateError.userMessage);
    const response = NextResponse.redirect(redirectUrl);
    clearGoogleOAuthState(response);
    return response;
  }

  try {
    const civicUser = await requireCivicWorkflowUser();
    const tokens = await exchangeGoogleOAuthCode(code);
    const profile = await fetchGoogleProfile(tokens.accessToken);
    await persistGoogleOAuthConnection({
      civicUserId: civicUser.id,
      tokens,
      profile,
    });

    const redirectUrl = new URL(oauthState.returnTo, request.url);
    redirectUrl.searchParams.set("google", "connected");
    const response = NextResponse.redirect(redirectUrl);
    clearGoogleOAuthState(response);
    logProviderAction("google_oauth_connected", {
      actorId: civicUser.id,
      email: profile.email,
      scopes: tokens.scopes,
    });
    return response;
  } catch (error) {
    logProviderAction(
      "google_oauth_callback_failed",
      {
        error: error instanceof Error ? error.message : "Unknown OAuth callback failure",
      },
      "error"
    );
    const redirectUrl = new URL(oauthState.returnTo, request.url);
    redirectUrl.searchParams.set("error", "google_oauth_exchange_failed");

    const message =
      error instanceof Error ? error.message : "Google OAuth callback failed.";
    redirectUrl.searchParams.set("error_detail", message.slice(0, 240));

    const response = NextResponse.redirect(redirectUrl);
    clearGoogleOAuthState(response);
    return response;
  }
}
