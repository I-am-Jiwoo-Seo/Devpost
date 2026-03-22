import { google } from "googleapis";

import { logProviderAction } from "@/lib/audit/logging";
import type { GoogleAccountConnection } from "@/lib/contracts/google-accounts";
import { decryptGoogleToken, encryptGoogleToken } from "@/lib/google/crypto";
import { createGoogleOAuthClient } from "@/lib/google/oauth";
import { mapGoogleErrorToAppError } from "@/lib/providers/errors";
import { withRetry } from "@/lib/providers/retry";
import { upsertGoogleAccountConnection } from "@/lib/repositories/google-accounts";
import { normalizeGoogleScopes } from "@/lib/google/scopes";

function isTokenStale(expiresAt: string | null): boolean {
  if (!expiresAt) {
    return false;
  }

  return Date.now() >= new Date(expiresAt).getTime() - 60_000;
}

export async function resolveAuthorizedGoogleClient(
  connection: GoogleAccountConnection
) {
  const oauth2Client = createGoogleOAuthClient();
  oauth2Client.setCredentials({
    access_token: decryptGoogleToken(connection.encryptedAccessToken),
    refresh_token: connection.encryptedRefreshToken
      ? decryptGoogleToken(connection.encryptedRefreshToken)
      : undefined,
    expiry_date: connection.tokenExpiry
      ? new Date(connection.tokenExpiry).getTime()
      : undefined,
    token_type: connection.tokenType ?? undefined,
  });

  let refreshedConnection = connection;

  if (isTokenStale(connection.tokenExpiry)) {
    if (!connection.encryptedRefreshToken) {
      throw mapGoogleErrorToAppError(
        new Error(
          "[google] Google access token expired and no refresh token is available. Reconnect Google to continue."
        )
      );
    }

    const { credentials } = await withRetry({
      label: "google_token_refresh",
      operation: () => oauth2Client.refreshAccessToken(),
      onRetry: ({ attempt, maxAttempts, delayMs, error }) => {
        logProviderAction("google_token_refresh_retry", {
          actorId: connection.civicUserId,
          googleEmail: connection.googleEmail,
          attempt,
          maxAttempts,
          delayMs,
          error:
            error instanceof Error ? error.message : "Unknown refresh failure",
        });
      },
    }).catch((error) => {
      throw mapGoogleErrorToAppError(error);
    });

    if (!credentials.access_token) {
      throw mapGoogleErrorToAppError(
        new Error(
          "[google] Google token refresh did not return a usable access token."
        )
      );
    }

    refreshedConnection = await upsertGoogleAccountConnection({
      civicUserId: connection.civicUserId,
      googleSubject: connection.googleSubject,
      googleEmail: connection.googleEmail,
      grantedScopes:
        typeof credentials.scope === "string" && credentials.scope.length
          ? normalizeGoogleScopes(credentials.scope.split(" "))
          : connection.grantedScopes,
      encryptedAccessToken: encryptGoogleToken(credentials.access_token),
      encryptedRefreshToken: credentials.refresh_token
        ? encryptGoogleToken(credentials.refresh_token)
        : connection.encryptedRefreshToken,
      tokenExpiry:
        typeof credentials.expiry_date === "number"
          ? new Date(credentials.expiry_date).toISOString()
          : connection.tokenExpiry,
      tokenType: credentials.token_type ?? connection.tokenType,
    });

    oauth2Client.setCredentials({
      access_token: decryptGoogleToken(refreshedConnection.encryptedAccessToken),
      refresh_token: refreshedConnection.encryptedRefreshToken
        ? decryptGoogleToken(refreshedConnection.encryptedRefreshToken)
        : undefined,
      expiry_date: refreshedConnection.tokenExpiry
        ? new Date(refreshedConnection.tokenExpiry).getTime()
        : undefined,
      token_type: refreshedConnection.tokenType ?? undefined,
    });
  }

  return {
    auth: oauth2Client,
    connection: refreshedConnection,
    calendar: google.calendar({ version: "v3", auth: oauth2Client }),
    gmail: google.gmail({ version: "v1", auth: oauth2Client }),
  };
}

export function getGoogleTokenReadiness(connection: GoogleAccountConnection): {
  tokenReady: boolean;
  tokenStatus: "ready" | "refreshable" | "reauth_required" | "unknown";
  note: string | null;
} {
  if (!connection.tokenExpiry) {
    return {
      tokenReady: true,
      tokenStatus: "unknown",
      note: "Google token expiry is not known. Execution may still succeed, but reconnect if Google asks to re-authenticate.",
    };
  }

  if (!isTokenStale(connection.tokenExpiry)) {
    return {
      tokenReady: true,
      tokenStatus: "ready",
      note: null,
    };
  }

  if (connection.encryptedRefreshToken) {
    return {
      tokenReady: true,
      tokenStatus: "refreshable",
      note: "Google access token is stale but refreshable. Execution can continue.",
    };
  }

  return {
    tokenReady: false,
    tokenStatus: "reauth_required",
    note: "Reconnect Google before running this workflow. The saved Google session expired and no refresh token is available.",
  };
}
