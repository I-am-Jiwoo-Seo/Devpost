type PublicEnvName =
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  | "NEXT_PUBLIC_CIVIC_CLIENT_ID"
  | "NEXT_PUBLIC_ALTERMIND_DEMO_MODE"
  | "NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW";

type OptionalServerEnvName =
  | "SUPABASE_SECRET_KEY"
  | "AI_GATEWAY_API_KEY"
  | "MEETING_AGENT_MODEL"
  | "ALTERMIND_PROVIDER_TIMEOUT_MS"
  | "ALTERMIND_APP_URL"
  | "ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION"
  | "ALTERMIND_PRIVACY_POLICY_URL"
  | "ALTERMIND_SUPPORT_EMAIL"
  | "GOOGLE_CLIENT_ID"
  | "GOOGLE_CLIENT_SECRET"
  | "GOOGLE_REDIRECT_URI"
  | "GOOGLE_TOKEN_ENCRYPTION_KEY"
  | "SLACK_BOT_TOKEN"
  | "SLACK_DEMO_TEAM_ID"
  | "SLACK_DEMO_CHANNEL_ID"
  | "DISCORD_BOT_TOKEN"
  | "DISCORD_DEFAULT_GUILD_ID"
  | "DISCORD_DEFAULT_CHANNEL_ID"
  | "DISCORD_CLIENT_ID"
  | "DISCORD_CLIENT_SECRET"
  | "DISCORD_REDIRECT_URI"
  | "CIVIC_AUTH_CLIENT_ID"
  | "CIVIC_MCP_URL"
  | "CIVIC_TOKEN"
  | "CIVIC_PERMISSION_MODE"
  | "CIVIC_DEV_GRANTED_PERMISSIONS"
  | "CIVIC_PERMISSION_REQUEST_URL"
  | "GEMINI_API_KEY"
  | "GEMINI_MODEL"
  | "ALTERMIND_CURRENT_USER_NAME"
  | "ALTERMIND_CURRENT_USER_ALIASES";

const missingEnvMessage = (name: string, usage: string) =>
  `[env] Missing required environment variable: ${name}. Set it in your altermind .env.local file before using ${usage}.`;

function readRequiredEnv(name: PublicEnvName) {
  const value = process.env[name];

  if (!value) {
    throw new Error(missingEnvMessage(name, "the Supabase-backed data layer"));
  }

  return value;
}

function readOptionalEnv(name: OptionalServerEnvName) {
  return process.env[name] ?? null;
}

function readOptionalCivicClientId() {
  return process.env.CIVIC_AUTH_CLIENT_ID ?? process.env.NEXT_PUBLIC_CIVIC_CLIENT_ID ?? null;
}

function parseCsvList(value: string | null): string[] {
  return value
    ? value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)
    : [];
}

export interface PublicEnv {
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
  NEXT_PUBLIC_CIVIC_CLIENT_ID: string | null;
  NEXT_PUBLIC_ALTERMIND_DEMO_MODE: string | null;
  NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW: string | null;
}

export interface ServerEnv extends PublicEnv {
  SUPABASE_SECRET_KEY: string | null;
  AI_GATEWAY_API_KEY: string | null;
  MEETING_AGENT_MODEL: string | null;
  ALTERMIND_PROVIDER_TIMEOUT_MS: string | null;
  ALTERMIND_APP_URL: string | null;
  ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION: string | null;
  ALTERMIND_PRIVACY_POLICY_URL: string | null;
  ALTERMIND_SUPPORT_EMAIL: string | null;
  GOOGLE_CLIENT_ID: string | null;
  GOOGLE_CLIENT_SECRET: string | null;
  GOOGLE_REDIRECT_URI: string | null;
  GOOGLE_TOKEN_ENCRYPTION_KEY: string | null;
  SLACK_BOT_TOKEN: string | null;
  SLACK_DEMO_TEAM_ID: string | null;
  SLACK_DEMO_CHANNEL_ID: string | null;
  DISCORD_BOT_TOKEN: string | null;
  DISCORD_DEFAULT_GUILD_ID: string | null;
  DISCORD_DEFAULT_CHANNEL_ID: string | null;
  DISCORD_CLIENT_ID: string | null;
  DISCORD_CLIENT_SECRET: string | null;
  DISCORD_REDIRECT_URI: string | null;
  CIVIC_AUTH_CLIENT_ID: string | null;
  CIVIC_MCP_URL: string | null;
  CIVIC_TOKEN: string | null;
  CIVIC_PERMISSION_MODE: string | null;
  CIVIC_DEV_GRANTED_PERMISSIONS: string | null;
  CIVIC_PERMISSION_REQUEST_URL: string | null;
  GEMINI_API_KEY: string | null;
  GEMINI_MODEL: string | null;
  ALTERMIND_CURRENT_USER_NAME: string | null;
  ALTERMIND_CURRENT_USER_ALIASES: string | null;
}

export interface DiscordEnv {
  DISCORD_BOT_TOKEN: string;
  DISCORD_DEFAULT_GUILD_ID: string | null;
  DISCORD_DEFAULT_CHANNEL_ID: string | null;
}

export interface SlackDemoEnv {
  SLACK_BOT_TOKEN: string;
  SLACK_DEMO_TEAM_ID: string;
  SLACK_DEMO_CHANNEL_ID: string;
}

export interface DiscordOAuthEnv {
  DISCORD_CLIENT_ID: string;
  DISCORD_CLIENT_SECRET: string;
  DISCORD_REDIRECT_URI: string;
}

export interface AnalyzeAiEnv {
  GEMINI_API_KEY: string;
  GEMINI_MODEL: string;
}

export interface MeetingAgentEnv {
  GEMINI_API_KEY: string;
  MEETING_AGENT_MODEL: string;
}

export interface CivicAuthEnv {
  CIVIC_AUTH_CLIENT_ID: string;
}

export interface CivicMcpEnv {
  CIVIC_MCP_URL: string | null;
  CIVIC_TOKEN: string | null;
}

export interface GoogleOAuthEnv {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
  GOOGLE_TOKEN_ENCRYPTION_KEY: string;
}

export interface CivicPermissionEnv {
  CIVIC_PERMISSION_MODE: "dev_fallback" | "civic_live";
  CIVIC_DEV_GRANTED_PERMISSIONS: string[];
  CIVIC_PERMISSION_REQUEST_URL: string | null;
}

export interface CurrentUserEnv {
  ALTERMIND_CURRENT_USER_NAME: string | null;
  ALTERMIND_CURRENT_USER_ALIASES: string[];
}

export interface DemoModeEnv {
  enabled: boolean;
  debugWorkflow: boolean;
  providerTimeoutMs: number;
}

export interface PublicRuntimeFlags {
  NEXT_PUBLIC_CIVIC_CLIENT_ID: string | null;
  NEXT_PUBLIC_ALTERMIND_DEMO_MODE: string | null;
  NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW: string | null;
}

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_MEETING_AGENT_MODEL = DEFAULT_GEMINI_MODEL;
export const DEFAULT_SLACK_DEMO_TEAM_ID = "T0ANVFK3ZT2";
export const DEFAULT_SLACK_DEMO_CHANNEL_ID = "C0AN17J44LS";
export const DEFAULT_CIVIC_PERMISSION_MODE = "dev_fallback";

export function getPublicEnv(): PublicEnv {
  return {
    NEXT_PUBLIC_SUPABASE_URL: readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: readRequiredEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    ),
    ...getPublicRuntimeFlags(),
  };
}

export function getServerEnv(): ServerEnv {
  return {
    ...getPublicEnv(),
    SUPABASE_SECRET_KEY: readOptionalEnv("SUPABASE_SECRET_KEY"),
    AI_GATEWAY_API_KEY: readOptionalEnv("AI_GATEWAY_API_KEY"),
    MEETING_AGENT_MODEL: readOptionalEnv("MEETING_AGENT_MODEL"),
    ALTERMIND_PROVIDER_TIMEOUT_MS: readOptionalEnv("ALTERMIND_PROVIDER_TIMEOUT_MS"),
    ALTERMIND_APP_URL: readOptionalEnv("ALTERMIND_APP_URL"),
    ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION: readOptionalEnv(
      "ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION"
    ),
    ALTERMIND_PRIVACY_POLICY_URL: readOptionalEnv("ALTERMIND_PRIVACY_POLICY_URL"),
    ALTERMIND_SUPPORT_EMAIL: readOptionalEnv("ALTERMIND_SUPPORT_EMAIL"),
    GOOGLE_CLIENT_ID: readOptionalEnv("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: readOptionalEnv("GOOGLE_CLIENT_SECRET"),
    GOOGLE_REDIRECT_URI: readOptionalEnv("GOOGLE_REDIRECT_URI"),
    GOOGLE_TOKEN_ENCRYPTION_KEY: readOptionalEnv("GOOGLE_TOKEN_ENCRYPTION_KEY"),
    SLACK_BOT_TOKEN: readOptionalEnv("SLACK_BOT_TOKEN"),
    SLACK_DEMO_TEAM_ID: readOptionalEnv("SLACK_DEMO_TEAM_ID") ?? DEFAULT_SLACK_DEMO_TEAM_ID,
    SLACK_DEMO_CHANNEL_ID: readOptionalEnv("SLACK_DEMO_CHANNEL_ID") ?? DEFAULT_SLACK_DEMO_CHANNEL_ID,
    DISCORD_BOT_TOKEN: readOptionalEnv("DISCORD_BOT_TOKEN"),
    DISCORD_DEFAULT_GUILD_ID: readOptionalEnv("DISCORD_DEFAULT_GUILD_ID"),
    DISCORD_DEFAULT_CHANNEL_ID: readOptionalEnv("DISCORD_DEFAULT_CHANNEL_ID"),
    DISCORD_CLIENT_ID: readOptionalEnv("DISCORD_CLIENT_ID"),
    DISCORD_CLIENT_SECRET: readOptionalEnv("DISCORD_CLIENT_SECRET"),
    DISCORD_REDIRECT_URI: readOptionalEnv("DISCORD_REDIRECT_URI"),
    CIVIC_AUTH_CLIENT_ID: readOptionalCivicClientId(),
    CIVIC_MCP_URL: readOptionalEnv("CIVIC_MCP_URL"),
    CIVIC_TOKEN: readOptionalEnv("CIVIC_TOKEN"),
    CIVIC_PERMISSION_MODE: readOptionalEnv("CIVIC_PERMISSION_MODE"),
    CIVIC_DEV_GRANTED_PERMISSIONS: readOptionalEnv("CIVIC_DEV_GRANTED_PERMISSIONS"),
    CIVIC_PERMISSION_REQUEST_URL: readOptionalEnv("CIVIC_PERMISSION_REQUEST_URL"),
    GEMINI_API_KEY: readOptionalEnv("GEMINI_API_KEY"),
    GEMINI_MODEL: readOptionalEnv("GEMINI_MODEL"),
    ALTERMIND_CURRENT_USER_NAME: readOptionalEnv("ALTERMIND_CURRENT_USER_NAME"),
    ALTERMIND_CURRENT_USER_ALIASES: readOptionalEnv("ALTERMIND_CURRENT_USER_ALIASES"),
  };
}

export function getSlackDemoEnv(): SlackDemoEnv {
  const token = readOptionalEnv("SLACK_BOT_TOKEN");

  if (!token) {
    throw new Error(
      missingEnvMessage("SLACK_BOT_TOKEN", "the Slack demo workspace onboarding flow")
    );
  }

  return {
    SLACK_BOT_TOKEN: token,
    SLACK_DEMO_TEAM_ID: readOptionalEnv("SLACK_DEMO_TEAM_ID") ?? DEFAULT_SLACK_DEMO_TEAM_ID,
    SLACK_DEMO_CHANNEL_ID:
      readOptionalEnv("SLACK_DEMO_CHANNEL_ID") ?? DEFAULT_SLACK_DEMO_CHANNEL_ID,
  };
}

export function getDiscordEnv(): DiscordEnv {
  const token = readOptionalEnv("DISCORD_BOT_TOKEN");

  if (!token) {
    throw new Error(
      missingEnvMessage("DISCORD_BOT_TOKEN", "the Discord sync integration")
    );
  }

  return {
    DISCORD_BOT_TOKEN: token,
    DISCORD_DEFAULT_GUILD_ID: readOptionalEnv("DISCORD_DEFAULT_GUILD_ID"),
    DISCORD_DEFAULT_CHANNEL_ID: readOptionalEnv("DISCORD_DEFAULT_CHANNEL_ID"),
  };
}

export function getAnalyzeAiEnv(): AnalyzeAiEnv {
  const apiKey = readOptionalEnv("GEMINI_API_KEY");
  const model = readOptionalEnv("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL;

  if (!apiKey) {
    throw new Error(
      missingEnvMessage("GEMINI_API_KEY", "the Gemini analysis flow")
    );
  }

  return {
    GEMINI_API_KEY: apiKey,
    GEMINI_MODEL: model,
  };
}

function parseBooleanFlag(value: string | null) {
  return value === "1" || value === "true" || value === "yes" || value === "on";
}

export function getDemoModeEnv(): DemoModeEnv {
  const timeoutRaw = readOptionalEnv("ALTERMIND_PROVIDER_TIMEOUT_MS");
  const timeout = timeoutRaw ? Number(timeoutRaw) : 20000;
  const requestedDemoMode = parseBooleanFlag(
    process.env.NEXT_PUBLIC_ALTERMIND_DEMO_MODE ?? null
  );
  const allowInProduction = parseBooleanFlag(
    process.env.ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION ?? null
  );
  const isProduction = process.env.NODE_ENV === "production";

  return {
    enabled: requestedDemoMode && (!isProduction || allowInProduction),
    debugWorkflow: parseBooleanFlag(
      process.env.NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW ?? null
    ),
    providerTimeoutMs:
      Number.isFinite(timeout) && timeout > 0 ? Math.round(timeout) : 20000,
  };
}

export function getPublicRuntimeFlags(): PublicRuntimeFlags {
  const demo = getDemoModeEnv();

  return {
    NEXT_PUBLIC_CIVIC_CLIENT_ID: readOptionalCivicClientId(),
    NEXT_PUBLIC_ALTERMIND_DEMO_MODE: demo.enabled ? "1" : null,
    NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW: demo.debugWorkflow ? "1" : null,
  };
}

function createLazyEnvProxy<T extends object>(resolver: () => T): T {
  return new Proxy({} as T, {
    get(_target, property) {
      if (typeof property !== "string") {
        return undefined;
      }

      return resolver()[property as keyof T];
    },
  });
}
export function getMeetingAgentEnv(): MeetingAgentEnv {
  const apiKey = readOptionalEnv("GEMINI_API_KEY");
  const model =
    readOptionalEnv("MEETING_AGENT_MODEL") ??
    readOptionalEnv("GEMINI_MODEL") ??
    DEFAULT_MEETING_AGENT_MODEL;

  if (!apiKey) {
    throw new Error(
      missingEnvMessage("GEMINI_API_KEY", "the meeting agent runtime")
    );
  }

  return {
    GEMINI_API_KEY: apiKey,
    MEETING_AGENT_MODEL: model,
  };
}

export function getDiscordOAuthEnv(): DiscordOAuthEnv {
  const clientId = readOptionalEnv("DISCORD_CLIENT_ID");
  const clientSecret = readOptionalEnv("DISCORD_CLIENT_SECRET");
  const redirectUri = readOptionalEnv("DISCORD_REDIRECT_URI");

  if (!clientId) {
    throw new Error(
      missingEnvMessage("DISCORD_CLIENT_ID", "the Discord onboarding flow")
    );
  }

  if (!clientSecret) {
    throw new Error(
      missingEnvMessage("DISCORD_CLIENT_SECRET", "the Discord onboarding flow")
    );
  }

  if (!redirectUri) {
    throw new Error(
      missingEnvMessage("DISCORD_REDIRECT_URI", "the Discord onboarding flow")
    );
  }

  return {
    DISCORD_CLIENT_ID: clientId,
    DISCORD_CLIENT_SECRET: clientSecret,
    DISCORD_REDIRECT_URI: redirectUri,
  };
}

export function getCurrentUserEnv(): CurrentUserEnv {
  return {
    ALTERMIND_CURRENT_USER_NAME: readOptionalEnv("ALTERMIND_CURRENT_USER_NAME"),
    ALTERMIND_CURRENT_USER_ALIASES: parseCsvList(
      readOptionalEnv("ALTERMIND_CURRENT_USER_ALIASES")
    ),
  };
}

export function getOptionalGoogleOAuthEnv(): GoogleOAuthEnv | null {
  const clientId = readOptionalEnv("GOOGLE_CLIENT_ID");
  const clientSecret = readOptionalEnv("GOOGLE_CLIENT_SECRET");
  const redirectUri = readOptionalEnv("GOOGLE_REDIRECT_URI");
  const encryptionKey = readOptionalEnv("GOOGLE_TOKEN_ENCRYPTION_KEY");

  if (!clientId || !clientSecret || !redirectUri || !encryptionKey) {
    return null;
  }

  return {
    GOOGLE_CLIENT_ID: clientId,
    GOOGLE_CLIENT_SECRET: clientSecret,
    GOOGLE_REDIRECT_URI: redirectUri,
    GOOGLE_TOKEN_ENCRYPTION_KEY: encryptionKey,
  };
}

export function getGoogleOAuthEnv(): GoogleOAuthEnv {
  const google = getOptionalGoogleOAuthEnv();

  if (!google) {
    throw new Error(
      "[env] Missing required Google OAuth configuration. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, and GOOGLE_TOKEN_ENCRYPTION_KEY in .env.local before using Google account connection or execution."
    );
  }

  return google;
}

export function getOptionalCivicAuthEnv(): CivicAuthEnv | null {
  const clientId = readOptionalCivicClientId();

  return clientId
    ? {
        CIVIC_AUTH_CLIENT_ID: clientId,
      }
    : null;
}

export function getCivicAuthEnv(): CivicAuthEnv {
  const civic = getOptionalCivicAuthEnv();

  if (!civic) {
    throw new Error(
      `[env] Missing required environment variable: CIVIC_AUTH_CLIENT_ID or NEXT_PUBLIC_CIVIC_CLIENT_ID. Set one in your altermind .env.local file before using the Civic-backed workflow authentication.`
    );
  }

  return civic;
}

export function getOptionalCivicMcpEnv(): CivicMcpEnv {
  return {
    CIVIC_MCP_URL: readOptionalEnv("CIVIC_MCP_URL"),
    CIVIC_TOKEN: readOptionalEnv("CIVIC_TOKEN"),
  };
}

export function getCivicPermissionEnv(): CivicPermissionEnv {
  const mode = readOptionalEnv("CIVIC_PERMISSION_MODE") ?? DEFAULT_CIVIC_PERMISSION_MODE;

  return {
    CIVIC_PERMISSION_MODE: mode === "civic_live" ? "civic_live" : "dev_fallback",
    CIVIC_DEV_GRANTED_PERMISSIONS: parseCsvList(
      readOptionalEnv("CIVIC_DEV_GRANTED_PERMISSIONS")
    ),
    CIVIC_PERMISSION_REQUEST_URL: readOptionalEnv("CIVIC_PERMISSION_REQUEST_URL"),
  };
}

export const publicRuntimeFlags = getPublicRuntimeFlags();
export const publicEnv = createLazyEnvProxy<PublicEnv>(() => {
  const runtimeFlags = getPublicRuntimeFlags();

  return {
    NEXT_PUBLIC_SUPABASE_URL: readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: readRequiredEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    ),
    NEXT_PUBLIC_CIVIC_CLIENT_ID: runtimeFlags.NEXT_PUBLIC_CIVIC_CLIENT_ID,
    NEXT_PUBLIC_ALTERMIND_DEMO_MODE: runtimeFlags.NEXT_PUBLIC_ALTERMIND_DEMO_MODE,
    NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW:
      runtimeFlags.NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW,
  };
});
export const env = createLazyEnvProxy<ServerEnv>(getServerEnv);




