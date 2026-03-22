# Milestone 8: Discord onboarding

## What changed
- `/boards/new` is the onboarding entrypoint for real Discord workspace creation.
- The flow now has two guided Discord steps:
  1. connect the user's Discord account with OAuth
  2. install AlterMind into the selected Discord server before channel loading
- After install returns to the app, the onboarding flow loads bot-readable text channels for that guild.
- Creating the workspace persists `workspaces.external_discord_guild_id` and selected `workspace_channels` rows.
- Workspace creation reuses the existing full-history sync pipeline instead of duplicating sync logic.

## Required environment variables
- `DISCORD_BOT_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_REDIRECT_URI`

`DISCORD_REDIRECT_URI` must match the callback configured in the Discord application settings. The current local value is `http://localhost:3000/api/discord/oauth/callback`.

## OAuth and install flow
1. Open `/boards/new` or click `Add Workspace` from the boards hub.
2. Connect Discord if there is no active onboarding session.
3. The app loads the connected user's guilds from `GET /api/discord/guilds`.
4. Select a guild in the onboarding UI.
5. Start the server install step through `GET /api/discord/install/start?guildId=...`.
6. Discord returns to the shared callback route at `/api/discord/oauth/callback`.
7. The callback distinguishes between account connection state and guild-install state, then redirects back into onboarding with the selected guild preserved.
8. After install success, the app loads channels from `GET /api/discord/guilds/[guildId]/channels`.
9. Submitting the channel selection calls `POST /api/workspaces/onboard`.

## Persistence model
- `workspaces.external_discord_guild_id` stores the selected guild.
- `workspace_channels.external_discord_channel_id` stores connected channel ids.
- `workspace_channels.is_selected` tracks which stored channels are active for sync.
- The onboarding write path is idempotent for an existing guild-backed workspace.

## Sync behavior
- Workspace onboarding calls the shared `syncWorkspaceDiscordHistory(...)` service.
- Sync paginates through the full accessible channel history page-by-page.
- Existing `discord_messages` rows are not duplicated.
- One failed channel does not prevent the rest of the selected channels from syncing.

## Testing locally
1. Ensure the Discord OAuth env vars are set in `.env.local`.
2. Make sure the Discord application callback URL matches `DISCORD_REDIRECT_URI`.
3. Start the app with `npm run dev`.
4. Open `/boards/new`.
5. Connect Discord, choose a guild, run the install step for that guild, then return to the app.
6. Confirm channels load only after install/continue.
7. Create the workspace and confirm new `workspaces`, `workspace_channels`, and backfilled `discord_messages` rows appear in Supabase.
