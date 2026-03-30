const env = process.env;

const nodeEnv = env.NODE_ENV ?? "development";
const vercelEnv = env.VERCEL_ENV ?? null;
const appUrl =
  env.ALTERMIND_APP_URL?.trim() ||
  (env.VERCEL_URL ? `https://${env.VERCEL_URL}` : nodeEnv === "development" ? "http://localhost:3000" : "");

const warnings = [];
const errors = [];

function requireWhen(condition, name, target) {
  if (condition && !env[name]) {
    errors.push(`${name} is required for ${target}.`);
  }
}

requireWhen(true, "NEXT_PUBLIC_SUPABASE_URL", "all environments");
requireWhen(true, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "all environments");
requireWhen(true, "AI_GATEWAY_API_KEY", "meeting plan drafting");
requireWhen(true, "NEXT_PUBLIC_CIVIC_CLIENT_ID", "Civic authentication");
requireWhen(true, "SLACK_BOT_TOKEN", "Slack-backed workflow analysis");

requireWhen(nodeEnv !== "development", "ALTERMIND_APP_URL", "preview and production launch checks");
requireWhen(nodeEnv !== "development", "GOOGLE_CLIENT_ID", "Google OAuth execution");
requireWhen(nodeEnv !== "development", "GOOGLE_CLIENT_SECRET", "Google OAuth execution");
requireWhen(nodeEnv !== "development", "GOOGLE_REDIRECT_URI", "Google OAuth execution");
requireWhen(nodeEnv !== "development", "GOOGLE_TOKEN_ENCRYPTION_KEY", "Google token storage");

if (nodeEnv === "production" && env.NEXT_PUBLIC_ALTERMIND_DEMO_MODE === "1") {
  errors.push("Demo mode is enabled in production. Disable NEXT_PUBLIC_ALTERMIND_DEMO_MODE before launch.");
}

if (nodeEnv === "production" && appUrl && !appUrl.startsWith("https://")) {
  errors.push("Production ALTERMIND_APP_URL must use HTTPS.");
}

if (env.GOOGLE_REDIRECT_URI && appUrl && !env.GOOGLE_REDIRECT_URI.startsWith(appUrl)) {
  warnings.push("GOOGLE_REDIRECT_URI does not match ALTERMIND_APP_URL. Verify per-environment callback URLs.");
}

if (nodeEnv !== "development" && !env.ALTERMIND_PRIVACY_POLICY_URL) {
  warnings.push("ALTERMIND_PRIVACY_POLICY_URL is missing. Google launch review may require a visible privacy policy.");
}

if (nodeEnv !== "development" && !env.ALTERMIND_SUPPORT_EMAIL) {
  warnings.push("ALTERMIND_SUPPORT_EMAIL is missing. Add a support contact before wider launch.");
}

console.log(`Launch verification for env=${nodeEnv} vercel=${vercelEnv ?? "none"} appUrl=${appUrl || "unset"}`);

if (warnings.length) {
  console.log("\nWarnings:");
  for (const warning of warnings) {
    console.log(`- ${warning}`);
  }
}

if (errors.length) {
  console.error("\nErrors:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("\nLaunch env verification passed.");
