import { google } from "googleapis";

import { logProviderAction } from "@/lib/audit/logging";
import { getGoogleOAuthEnv } from "@/lib/env";
import { encryptGoogleToken } from "@/lib/google/crypto";
import { mapGoogleErrorToAppError } from "@/lib/providers/errors";
import { withRetry } from "@/lib/providers/retry";
import { getGoogleScopesForPermissions, normalizeGoogleScopes } from "@/lib/google/scopes";
import { upsertGoogleAccountConnection } from "@/lib/repositories/google-accounts";
import type { AgentPermissionId } from "@/lib/permissions/permissions";

export interface GoogleOAuthTokens {
  accessToken: string;
  refreshToken: string | null;
  expiryDate: string | null;
  scopes: string[];
  tokenType: string | null;
}

export interface GoogleProfile {
  subject: string;
  email: string;
}

export function createGoogleOAuthClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } =
    getGoogleOAuthEnv();

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );
}

export function buildGoogleOAuthAuthorizeUrl(input: {
  permissions: ReadonlyArray<AgentPermissionId>;
  state: string;
}): string {
  const oauth2Client = createGoogleOAuthClient();
  const scopes = getGoogleScopesForPermissions(input.permissions);

  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    include_granted_scopes: true,
    prompt: "consent",
    scope: scopes,
    state: input.state,
  });
}

export async function exchangeGoogleOAuthCode(
  code: string
): Promise<GoogleOAuthTokens> {
  const oauth2Client = createGoogleOAuthClient();
  const { tokens } = await oauth2Client.getToken(code).catch((error) => {
    throw mapGoogleErrorToAppError(error);
  });

  if (!tokens.access_token) {
    throw new Error(
      "[google-oauth] Google OAuth token exchange did not return an access token."
    );
  }

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? null,
    expiryDate:
      typeof tokens.expiry_date === "number"
        ? new Date(tokens.expiry_date).toISOString()
        : null,
    scopes: normalizeGoogleScopes((tokens.scope ?? "").split(" ")),
    tokenType: tokens.token_type ?? null,
  };
}

export async function fetchGoogleProfile(
  accessToken: string
): Promise<GoogleProfile> {
  const oauth2Client = createGoogleOAuthClient();
  oauth2Client.setCredentials({ access_token: accessToken });
  const oauth2 = google.oauth2({
    version: "v2",
    auth: oauth2Client,
  });
  const { data } = await withRetry({
    label: "google_profile_fetch",
    operation: () => oauth2.userinfo.get(),
    onRetry: ({ attempt, maxAttempts, delayMs, error }) => {
      logProviderAction("google_profile_fetch_retry", {
        attempt,
        maxAttempts,
        delayMs,
        error: error instanceof Error ? error.message : "Unknown profile failure",
      });
    },
  }).catch((error) => {
    throw mapGoogleErrorToAppError(error);
  });

  if (!data.id || !data.email) {
    throw new Error(
      "[google-oauth] Google profile lookup did not return a stable subject and email."
    );
  }

  return {
    subject: data.id,
    email: data.email,
  };
}

export async function persistGoogleOAuthConnection(input: {
  civicUserId: string;
  tokens: GoogleOAuthTokens;
  profile: GoogleProfile;
}) {
  return upsertGoogleAccountConnection({
    civicUserId: input.civicUserId,
    googleSubject: input.profile.subject,
    googleEmail: input.profile.email,
    grantedScopes: input.tokens.scopes,
    encryptedAccessToken: encryptGoogleToken(input.tokens.accessToken),
    encryptedRefreshToken: input.tokens.refreshToken
      ? encryptGoogleToken(input.tokens.refreshToken)
      : null,
    tokenExpiry: input.tokens.expiryDate,
    tokenType: input.tokens.tokenType,
  });
}
