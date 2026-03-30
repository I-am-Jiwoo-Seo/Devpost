# Milestone 3: Discord Ingestion

## What changed
- Added Discord env support in `src/lib/env.ts` for `DISCORD_BOT_TOKEN`, `DISCORD_DEFAULT_GUILD_ID`, and `DISCORD_DEFAULT_CHANNEL_ID`.
- Added a small Discord REST integration layer in `src/lib/discord/client.ts`, `src/lib/discord/mappers.ts`, and `src/lib/discord/types.ts`.
- Added a shared normalization helper in `src/lib/discord/content.ts` so both ingestion and UI fallbacks derive the same readable message summaries.
- Added a POST sync route at `src/app/api/discord/sync/route.ts`.
- Extended `src/lib/repositories/workspaces.ts` to upsert `workspace_channels` by `external_discord_channel_id` and update workspace sync metadata.
- Extended `src/lib/repositories/messages.ts` to read recent workspace messages and safely insert or refresh existing Discord rows by `external_message_id`.
- Extended `src/lib/mappers/board-mappers.ts` so board pages can render readable Discord message content from either stored `content` or the raw Discord payload.
- Added lightweight message-type badges in `src/components/boards/discord-sync-panel.tsx` and `src/components/task/source-message-list.tsx`.
- Upgraded sync to paginate through full accessible channel history page-by-page instead of stopping after a tiny recent batch.
- Added bounded retry handling for Discord rate limits and transient upstream failures in `src/lib/discord/client.ts`.

## Existing schema usage
- `public.workspaces.external_discord_guild_id` stores the guild associated with the workspace.
- `public.workspace_channels.external_discord_channel_id` stores the Discord channel id used for sync.
- `public.discord_messages.external_message_id` stores the Discord message id and is used for duplicate-safe matching in code.
- `public.discord_messages.content` now stores either plain text content or a readable derived fallback.
- `public.discord_messages.raw_payload` still stores the full Discord payload for later extraction work.
- `public.discord_messages.timestamp` stores the original Discord message timestamp and is the same field rendered in the UI.
- `public.workspaces.last_synced_at` and `public.workspaces.last_message_at` are updated after a successful sync.
- `public.workspace_channels.linked_message_count` is recalculated from stored message rows after each sync.

## Normalization rules
The Discord mapper now applies these rules in order:
1. Use plain `content` when present.
2. If plain content is empty, extract readable embed text from title, description, fields, provider, and URL.
3. If embed text is still empty, summarize attachments using filename or URL.
4. If there is no attachment text, summarize stickers.
5. If the payload is system-like, store a labeled system message.
6. Otherwise store `[No readable text]`.

## Discord access note
This app uses a Discord bot token against the REST API.
If message bodies are still empty after these normalization fixes, verify:
- the bot can read the target channel
- the bot has access to the relevant guild/channel history
- the Message Content privileged intent is enabled for the Discord application when needed

## Route behavior
`POST /api/discord/sync`

Request body:
```json
{
  "boardId": "ai-encode-hackathon"
}
```

Supported request fields:
- `boardId` or `workspaceSlug`
- optional `channelId`
- optional `limit` between `1` and `100`, now used as Discord page size rather than total sync size

Channel selection behavior:
1. if `channelId` is passed, sync only that channel
2. otherwise sync every selected stored workspace channel with an `external_discord_channel_id`
3. if no selected stored channels exist, fall back to `DISCORD_DEFAULT_CHANNEL_ID`

Response shape:
- `boardId`
- `channelsProcessed`
- `fetchedCount`
- `savedCount`
- `updatedCount`
- `duplicateCount`
- `pageCount`
- `channels`
- `failures`
- `messages`

## Full-history backfill behavior
- Sync fetches Discord messages newest-to-oldest in pages.
- After each page, it uses the oldest message id from that page as the next `before` cursor.
- Sync stops only when Discord returns an empty page or the final page is smaller than the page size.
- Messages are processed page-by-page to keep memory usage bounded.
- Existing rows are checked per page and are not inserted again.
- Repeated syncs are safe and mainly refresh changed rows while counting duplicates skipped.

## Rate-limit and retry handling
- `429` responses respect Discord `retry-after` and retry with bounded attempts.
- `502`, `503`, and `504` responses retry with a small linear backoff.
- Retries are logged concisely and stay server-side.

## Pages now reading DB-first Discord data
- `/boards`
- `/boards/[boardId]`
- `/boards/[boardId]/context`
- `/boards/[boardId]/people`

The board detail page now surfaces recent stored Discord messages in the dashboard card while keeping the existing task and drawer UI intact.

## Fallback behavior that still exists
- Board routes still fall back to `src/lib/mock-data.ts` when the workspace cannot be loaded from Supabase.
- Discord sync itself does not fall back to mock data. It returns a real error if the workspace, channel, env, or Discord API call is invalid.
- Empty tasks, context, members, or messages remain safe. The board shell still renders with partial DB data.
- Old rows with good `raw_payload` can render better immediately through mapper-level fallback, even before re-sync.
- One failed channel does not necessarily fail the whole workspace sync. Failures are aggregated in the response payload.

## Minimal manual records still needed
Required:
- one `workspaces` row with a route-compatible `slug`

Recommended for the Discord sync flow:
- set `workspaces.external_discord_guild_id` if you want guild mismatch protection before the first sync
- or leave it null and let the first successful sync populate it when Discord returns a guild id
- selected `workspace_channels` rows with `external_discord_channel_id` if you want multi-channel backfill without relying on the env default

Optional:
- `workspace_context`, `workspace_members`, and `tasks` rows for fuller boards

## How to test a full-history backfill locally
1. Add `DISCORD_BOT_TOKEN` to `.env.local`.
2. Set `DISCORD_DEFAULT_GUILD_ID` and `DISCORD_DEFAULT_CHANNEL_ID` if you want a default fallback target.
3. Ensure a `workspaces` row exists with a slug that matches your board route.
4. Ensure at least one selected `workspace_channels` row exists for the workspace, or rely on the default channel env var.
5. Start the app with `npm run dev`.
6. Open `/boards/<slug>`.
7. Click `Sync history` in the Discord panel.
8. Confirm server logs show page-by-page fetches and channel completion summaries.
9. Confirm `discord_messages` grows beyond just a recent batch and repeated syncs do not create duplicates.
10. Confirm `workspace_channels.linked_message_count`, `workspaces.last_synced_at`, and `workspaces.last_message_at` update in Supabase.

## What remains for later milestones
- scheduled background syncs
- richer channel management UI beyond the existing board-level sync control
- smarter resume optimization beyond straightforward full-history page traversal
- AI extraction work built on top of the stored Discord history
