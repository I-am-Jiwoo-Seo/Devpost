import { z } from "zod";

export const providerErrorCodeSchema = z.enum([
  "board_policy_blocked",
  "civic_authorization_required",
  "civic_execution_failed",
  "civic_not_configured",
  "civic_tool_unavailable",
  "civic_transport_failed",
  "duplicate_execution_blocked",
  "google_not_configured",
  "google_reauth_required",
  "google_missing_scope",
  "google_rate_limited",
  "google_temporal_failure",
  "google_write_failed",
  "oauth_redirect_mismatch",
  "oauth_invalid_state",
  "provider_timeout",
  "unknown_provider_failure",
]);

export type ProviderErrorCode = z.infer<typeof providerErrorCodeSchema>;

export class AppProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly provider: string;
  readonly retryable: boolean;
  readonly statusCode: number;
  readonly userMessage: string;
  readonly details: Record<string, unknown> | null;

  constructor(input: {
    code: ProviderErrorCode;
    provider: string;
    message: string;
    userMessage: string;
    retryable?: boolean;
    statusCode?: number;
    details?: Record<string, unknown> | null;
  }) {
    super(input.message);
    this.name = "AppProviderError";
    this.code = input.code;
    this.provider = input.provider;
    this.retryable = Boolean(input.retryable);
    this.statusCode = input.statusCode ?? 400;
    this.userMessage = input.userMessage;
    this.details = input.details ?? null;
  }
}

function extractGoogleStatus(error: unknown): number | null {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "status" in error.response &&
    typeof error.response.status === "number"
  ) {
    return error.response.status;
  }

  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "number"
  ) {
    return error.code;
  }

  return null;
}

function extractGoogleReasons(error: unknown): string[] {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response &&
    error.response.data &&
    typeof error.response.data === "object" &&
    "error" in error.response.data &&
    error.response.data.error &&
    typeof error.response.data.error === "object" &&
    "errors" in error.response.data.error &&
    Array.isArray(error.response.data.error.errors)
  ) {
    return error.response.data.error.errors
      .map((entry) =>
        entry && typeof entry === "object" && "reason" in entry
          ? String(entry.reason)
          : null
      )
      .filter((reason): reason is string => Boolean(reason));
  }

  return [];
}

export function isRetryableProviderError(error: unknown): boolean {
  if (error instanceof AppProviderError) {
    return error.retryable;
  }

  const status = extractGoogleStatus(error);
  const reasons = extractGoogleReasons(error);

  if (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return true;
  }

  return reasons.some((reason) =>
    [
      "rateLimitExceeded",
      "userRateLimitExceeded",
      "quotaExceeded",
      "backendError",
      "internalError",
    ].includes(reason)
  );
}

export function mapGoogleErrorToAppError(error: unknown): AppProviderError {
  if (error instanceof AppProviderError) {
    return error;
  }

  const status = extractGoogleStatus(error);
  const reasons = extractGoogleReasons(error);
  const message =
    error instanceof Error ? error.message : "Unknown Google provider failure.";
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("redirect_uri_mismatch") ||
    reasons.includes("redirect_uri_mismatch")
  ) {
    return new AppProviderError({
      code: "oauth_redirect_mismatch",
      provider: "google",
      message,
      userMessage:
        "Google OAuth redirect settings do not match this environment. Check the configured callback URL before going live.",
      statusCode: 500,
      details: { status, reasons },
    });
  }

  if (
    lowerMessage.includes("invalid_grant") ||
    lowerMessage.includes("token expired") ||
    lowerMessage.includes("revoked") ||
    reasons.includes("invalid_grant")
  ) {
    return new AppProviderError({
      code: "google_reauth_required",
      provider: "google",
      message,
      userMessage:
        "Reconnect your Google account to continue. The saved Google session is no longer valid.",
      statusCode: 409,
      details: { status, reasons },
    });
  }

  if (
    status === 403 &&
    (lowerMessage.includes("insufficient permission") ||
      lowerMessage.includes("insufficient authentication scopes") ||
      reasons.includes("insufficientPermissions"))
  ) {
    return new AppProviderError({
      code: "google_missing_scope",
      provider: "google",
      message,
      userMessage:
        "The connected Google account is missing one or more required scopes. Re-authorize Google access and try again.",
      statusCode: 403,
      details: { status, reasons },
    });
  }

  if (isRetryableProviderError(error)) {
    return new AppProviderError({
      code: status === 429 ? "google_rate_limited" : "google_temporal_failure",
      provider: "google",
      message,
      userMessage:
        status === 429
          ? "Google is rate-limiting requests right now. Wait a moment and retry."
          : "Google is temporarily unavailable. Retry the step in a moment.",
      retryable: true,
      statusCode: status ?? 503,
      details: { status, reasons },
    });
  }

  return new AppProviderError({
    code: "google_write_failed",
    provider: "google",
    message,
    userMessage:
      "Google could not complete this step. Review the workflow timeline and try again.",
    statusCode: status ?? 502,
    details: { status, reasons },
  });
}

export function mapOAuthErrorToAppError(
  code: "oauth_redirect_mismatch" | "oauth_invalid_state" | "google_reauth_required",
  message: string
) {
  if (code === "oauth_invalid_state") {
    return new AppProviderError({
      code,
      provider: "oauth",
      message,
      userMessage:
        "The OAuth return could not be verified. Start the connection flow again.",
      statusCode: 400,
    });
  }

  if (code === "google_reauth_required") {
    return new AppProviderError({
      code,
      provider: "google",
      message,
      userMessage:
        "Reconnect your Google account to continue. The saved Google session is no longer valid.",
      statusCode: 409,
    });
  }

  return new AppProviderError({
    code,
    provider: "oauth",
    message,
    userMessage:
      "OAuth redirect settings do not match this environment. Update the configured callback URL.",
    statusCode: 500,
  });
}

export function mapUnknownProviderError(error: unknown, provider: string) {
  if (error instanceof AppProviderError) {
    return error;
  }

  const message =
    error instanceof Error ? error.message : "Unknown provider failure.";

  return new AppProviderError({
    code: "unknown_provider_failure",
    provider,
    message,
    userMessage:
      "A provider request failed unexpectedly. Check the workflow timeline and retry if needed.",
    statusCode: 500,
  });
}
