# Milestone 9: user-aware task extraction

## What changed
- Analyze now accepts a minimal current-user context for MVP.
- If no explicit request payload is provided, the server resolves current-user identity from env.
- Gemini is prompted to return only tasks relevant to the current user.
- Persisted tasks now store relevance and ownership metadata.
- Board hydration defaults to only user-relevant tasks when a current-user context is configured.

## Current-user context
MVP user context is configured through env:
- `ALTERMIND_CURRENT_USER_NAME`
- `ALTERMIND_CURRENT_USER_ALIASES`

Aliases are comma-separated. Example:

```env
ALTERMIND_CURRENT_USER_NAME=Jiwoo
ALTERMIND_CURRENT_USER_ALIASES=jiwoo,jiwoo kim,jw
```

The server also tries to match that identity to `workspace_members.name` for the current workspace.

## Gemini relevance rules
The prompt now tells Gemini to keep a task only when the current user is clearly expected to act or decide. Each proposal includes:
- `relevant_to_user`
- `relevance_reason`
- `owner_name`
- `owner_type`
- `requires_user_action`

Tasks clearly owned by other people are discarded before insertion.

## Persistence
Tasks now persist these fields in `public.tasks`:
- `relevant_to_user`
- `relevance_reason`
- `owner_name`
- `owner_type`
- `requires_user_action`

Run:
- `supabase/migrations/0004_task_user_relevance_metadata.sql`

## Default board filtering
When a current-user context is configured, board queries keep only tasks that are:
- explicitly marked `relevant_to_user = true`, or
- assigned to the matched workspace member, or
- tagged with `owner_type = current_user`

Legacy tasks without relevance metadata will usually fall out of the default board view after this milestone unless they have a safe owner fallback.

## Testing with Jiwoo
1. Set `ALTERMIND_CURRENT_USER_NAME=Jiwoo` in `.env.local`.
2. Optionally set `ALTERMIND_CURRENT_USER_ALIASES`.
3. Run the migration.
4. Sync Discord messages for the workspace.
5. Run Analyze.
6. Confirm only Jiwoo-relevant tasks are inserted and shown on the board.
