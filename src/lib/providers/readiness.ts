import { z } from "zod";

import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import {
  getCurrentUserEnv,
  getDemoModeEnv,
  getMeetingAgentEnv,
  getOptionalCivicAuthEnv,
  getOptionalGoogleOAuthEnv,
  getServerEnv,
} from "@/lib/env";
import { getGoogleConnectionStatus } from "@/lib/google/status";
import type { AgentPermissionId } from "@/lib/permissions/permissions";

export const launchWarningSchema = z
  .object({
    code: z.string(),
    severity: z.enum(["info", "warning", "error"]),
    message: z.string(),
  })
  .strict();

export const providerReadinessSchema = z
  .object({
    environment: z
      .object({
        nodeEnv: z.string(),
        vercelEnv: z.string().nullable(),
        appUrl: z.string().nullable(),
        demoModeEnabled: z.boolean(),
      })
      .strict(),
    slack: z
      .object({
        ready: z.boolean(),
        reason: z.string().nullable(),
      })
      .strict(),
    civic: z
      .object({
        configured: z.boolean(),
        authenticated: z.boolean(),
        reason: z.string().nullable(),
      })
      .strict(),
    google: z
      .object({
        configured: z.boolean(),
        connected: z.boolean(),
        tokenReady: z.boolean(),
        reason: z.string().nullable(),
      })
      .strict(),
    agent: z
      .object({
        ready: z.boolean(),
        model: z.string().nullable(),
        reason: z.string().nullable(),
      })
      .strict(),
    launchWarnings: z.array(launchWarningSchema),
  })
  .strict();

export type LaunchWarning = z.infer<typeof launchWarningSchema>;
export type ProviderReadiness = z.infer<typeof providerReadinessSchema>;

function resolveAppUrl() {
  const explicit = process.env.ALTERMIND_APP_URL?.trim();

  if (explicit) {
    return explicit;
  }

  if (process.env.VERCEL_URL?.trim()) {
    return `https://${process.env.VERCEL_URL.trim()}`;
  }

  return process.env.NODE_ENV === "development" ? "http://localhost:3000" : null;
}

export function getLaunchWarnings(): LaunchWarning[] {
  const env = getServerEnv();
  const google = getOptionalGoogleOAuthEnv();
  const civic = getOptionalCivicAuthEnv();
  const demo = getDemoModeEnv();
  const appUrl = resolveAppUrl();
  const warnings: LaunchWarning[] = [];

  if (process.env.NODE_ENV === "production" && demo.enabled) {
    warnings.push({
      code: "demo_mode_enabled_in_production",
      severity: "error",
      message:
        "Demo mode is enabled in production. Disable NEXT_PUBLIC_ALTERMIND_DEMO_MODE before launch.",
    });
  }

  if (!appUrl) {
    warnings.push({
      code: "missing_app_url",
      severity: "warning",
      message:
        "No public app URL is configured. Set ALTERMIND_APP_URL for preview and production launch checks.",
    });
  }

  if (!google) {
    warnings.push({
      code: "google_not_configured",
      severity: "warning",
      message:
        "Google OAuth is not fully configured. Calendar and Gmail execution will stay blocked.",
    });
  } else if (appUrl && !google.GOOGLE_REDIRECT_URI.startsWith(appUrl)) {
    warnings.push({
      code: "google_redirect_mismatch_risk",
      severity: "warning",
      message:
        "GOOGLE_REDIRECT_URI does not match the current app URL. Verify redirect URIs for each environment before launch.",
    });
  }

  if (!civic) {
    warnings.push({
      code: "civic_not_configured",
      severity: "warning",
      message:
        "Civic Auth is not configured. Sensitive workflow actions cannot be verified safely.",
    });
  }

  if (!env.SLACK_BOT_TOKEN) {
    warnings.push({
      code: "slack_not_configured",
      severity: "warning",
      message:
        "Slack bot access is missing. Real Slack-backed workflow analysis will fail until SLACK_BOT_TOKEN is configured.",
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    warnings.push({
      code: "agent_provider_not_configured",
      severity: "warning",
      message:
        "Gemini is not configured. The meeting agent cannot draft plans until GEMINI_API_KEY is set.",
    });
  }

  if (process.env.NODE_ENV === "production" && !appUrl?.startsWith("https://")) {
    warnings.push({
      code: "app_url_not_https",
      severity: "error",
      message:
        "Production app URL is not HTTPS. Update ALTERMIND_APP_URL and provider callbacks before launch.",
    });
  }

  if (!process.env.ALTERMIND_PRIVACY_POLICY_URL && process.env.NODE_ENV !== "development") {
    warnings.push({
      code: "privacy_policy_missing",
      severity: "warning",
      message:
        "Add a privacy policy URL before wider Google OAuth launch, especially if using sensitive scopes.",
    });
  }

  return warnings;
}

export async function getProviderReadiness(input?: {
  user?: CivicWorkflowUser | null;
  requestedPermissions?: ReadonlyArray<AgentPermissionId>;
}) {
  const demo = getDemoModeEnv();
  const googleEnv = getOptionalGoogleOAuthEnv();
  const civic = getOptionalCivicAuthEnv();
  const currentUser = getCurrentUserEnv();
  const appUrl = resolveAppUrl();
  const googleStatus = await getGoogleConnectionStatus(input?.user ?? null, {
    requestedPermissions: input?.requestedPermissions ?? [],
  });

  let agentReady = false;
  let agentModel: string | null = null;
  let agentReason: string | null = null;

  try {
    const meetingEnv = getMeetingAgentEnv();
    agentReady = true;
    agentModel = meetingEnv.MEETING_AGENT_MODEL;
  } catch (error) {
    agentReason =
      error instanceof Error ? error.message : "Meeting agent environment is incomplete.";
  }

  return providerReadinessSchema.parse({
    environment: {
      nodeEnv: process.env.NODE_ENV ?? "development",
      vercelEnv: process.env.VERCEL_ENV ?? null,
      appUrl,
      demoModeEnabled: demo.enabled,
    },
    slack: {
      ready: Boolean(getServerEnv().SLACK_BOT_TOKEN),
      reason: getServerEnv().SLACK_BOT_TOKEN
        ? null
        : "Slack bot token is missing.",
    },
    civic: {
      configured: Boolean(civic),
      authenticated: Boolean(input?.user),
      reason: !civic
        ? "Civic is not configured."
        : input?.user
          ? null
          : currentUser.ALTERMIND_CURRENT_USER_NAME
            ? "No Civic session is active for the current request."
            : "No Civic session is active for the current request.",
    },
    google: {
      configured: Boolean(googleEnv),
      connected: googleStatus.connected,
      tokenReady: googleStatus.tokenReady,
      reason: googleStatus.note,
    },
    agent: {
      ready: agentReady,
      model: agentModel,
      reason: agentReason,
    },
    launchWarnings: getLaunchWarnings(),
  });
}
