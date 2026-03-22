# Milestone 11: Civic ↔ Discord Identity Linking

This milestone adds a persisted workspace-scoped identity link between the authenticated Civic user and their Discord account.

## What changed

- A Civic user can now be linked to a Discord identity for a workspace.
- The link is stored in `public.civic_discord_identity_links`.
- Workspace task filtering and Gemini analysis now prefer the linked Discord identity over loose display-name matching.
- Execute and dismiss still use Civic as the authenticated actor identity.

## Schema

Run:

- `supabase/migrations/0006_civic_discord_identity_links.sql`

The new table stores:

- `civic_user_id`
- `workspace_id`
- `external_discord_guild_id`
- `external_discord_user_id`
- `discord_username`
- `discord_display_name`

## How linking works

### Standard onboarding path

During `POST /api/workspaces/onboard`, if the user is:

- signed in with Civic, and
- connected to Discord OAuth

then AlterMind stores a Civic ↔ Discord identity link automatically for the newly created workspace.

### Existing workspace path

For an already-created workspace, the app now exposes:

- `POST /api/workspaces/[workspaceId]/link-discord-identity`

This requires:

- a valid Civic session
- a valid Discord OAuth session

and persists the link for that workspace.

## Analysis and filtering behavior

The app now resolves the current workspace user in this order:

1. exact linked Discord identity
2. fallback heuristic name/alias matching

Gemini receives the linked Discord identity as primary context:

- linked Discord user id
- linked Discord display name
- aliases
- resolution mode

Board filtering uses the same resolved identity path, so default board views are more accurate for the linked user.

## Local testing

1. Apply `0006_civic_discord_identity_links.sql`
2. Ensure both Civic and Discord sessions are available
3. Create a workspace through Discord onboarding while signed in with Civic
4. Confirm a row appears in `public.civic_discord_identity_links`
5. Run Analyze on that workspace
6. Confirm user-specific tasks are extracted more accurately for the linked user
7. Open the board and confirm the default task set matches the linked identity more closely than name-only fallback
