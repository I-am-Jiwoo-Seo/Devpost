# Milestone 4: AI Task Extraction

## Required env vars
- `GEMINI_API_KEY`
- `GEMINI_MODEL`

## How analyze works
1. The board Analyze button calls `POST /api/workspaces/[workspaceId]/analyze`.
2. The server loads recent Discord messages from Supabase for that workspace.
3. Only recent messages created after the latest completed analysis run are considered.
4. Messages are filtered down to analyzable content and formatted into a prompt.
5. Gemini returns schema-constrained JSON with grounded task proposals.
6. The response is validated and normalized with Zod before any DB writes happen.
7. One `analysis_runs` row is created for the run.
8. New proposals are written into `tasks`.
9. Matching message ids are written into `task_source_links`.
10. The board refreshes and reads the new tasks from the existing DB-first board queries.

## Notes
- The analyze route lives at `src/app/api/workspaces/[workspaceId]/analyze/route.ts`.
- Provider is stored as `gemini` in `analysis_runs`.
- New proposals are inserted with `status = detected`, so they appear in the first board column immediately.
- Duplicate control is lightweight:
  - skip messages older than the latest completed run
  - skip inserting proposals whose normalized title already appears in recent workspace tasks
- If no new analyzable messages exist, the route returns a success payload with no inserted tasks.
- No migration is required for this milestone. It uses the existing `analysis_runs`, `tasks`, and `task_source_links` tables.

## How to test
1. Ensure Discord sync has already written recent rows into `discord_messages`.
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env.local`.
3. Run `npm run dev`.
4. Open a real board route.
5. Click `Analyze`.
6. Confirm:
   - a row appears in `analysis_runs`
   - rows appear in `tasks`
   - rows appear in `task_source_links`
   - the board refreshes and shows the inserted tasks in the detected column
