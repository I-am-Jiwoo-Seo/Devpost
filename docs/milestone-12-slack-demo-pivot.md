# Milestone 12: Slack Demo Pivot

## What changed

- `/boards/new` now opens a Slack demo onboarding flow instead of the Discord installer flow.
- The demo flow creates or refreshes one workspace from a single configured Slack team/channel.
- Slack message history is paged through the Slack Web API and persisted through the existing message repository.
- Civic-backed task review, execute, and dismiss flows remain unchanged.

## Temporary compatibility strategy

This pivot keeps the existing Supabase schema and board contracts intact for demo speed.

- `workspaces.external_discord_guild_id` temporarily stores the Slack team id.
- `workspace_channels.external_discord_channel_id` temporarily stores the Slack channel id.
- `discord_messages` temporarily stores normalized Slack messages.

This is an intentional compatibility shim so the board, task grounding, and analysis flow continue working while the provider model is still Discord-shaped.

## Required env vars

- `SLACK_BOT_TOKEN`
- `SLACK_DEMO_TEAM_ID`
- `SLACK_DEMO_CHANNEL_ID`

The current local demo defaults are the supplied Slack ids if the team/channel env vars are omitted, but `SLACK_BOT_TOKEN` is still required.

## How the demo onboarding works

1. Open `/boards/new`.
2. Confirm the configured Slack team/channel target.
3. Click `Create workspace`.
4. AlterMind creates or refreshes a workspace row.
5. AlterMind links the configured Slack channel into `workspace_channels`.
6. AlterMind backfills the full accessible Slack history page-by-page.
7. AlterMind routes into the existing board flow.

## How the Slack sync works

- Uses `conversations.info` to resolve the configured conversation.
- Uses `conversations.history` with cursor pagination until history is exhausted.
- Uses `users.info` on demand to resolve display names for authors.
- Writes only new or changed rows through the existing duplicate-safe repository path.

## Current scope limits

- This milestone is intentionally single-channel and demo-first.
- Slack OAuth, Slack channel selection UI, and Civic↔Slack identity linking are not implemented in this slice.
- The existing Discord code remains in the repo but is no longer the main onboarding path.
