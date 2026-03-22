# Milestone 1 Backend Foundation

## What was added

- environment validation in `src/lib/env.ts`
- Supabase client utilities in `src/lib/supabase/*`
- canonical backend/domain contracts in `src/lib/contracts/*`
- pure board view-model mapper in `src/lib/mappers/board-mappers.ts`
- server-side repositories in `src/lib/repositories/*`
- starter SQL schema in `supabase/migrations/0001_initial_mvp_schema.sql`
- Supabase setup notes in `supabase/README.md`
- route-level board loading boundary refactor to repository-backed queries with fallback

## What is still fake

- `src/lib/mock-data.ts` still exists as the fallback data source
- Discord ingestion is not implemented
- Gemini analysis is not implemented
- Civic auth/approval is not implemented
- next moves are still UI-only in the database-backed path
- approval decisions are loaded but not yet projected into richer UI behavior

## Milestone 2 files likely to change

- `src/lib/repositories/board-queries.ts`
- `src/lib/repositories/workspaces.ts`
- `src/lib/repositories/messages.ts`
- `src/lib/repositories/tasks.ts`
- `src/lib/repositories/context.ts`
- `src/lib/mappers/board-mappers.ts`
- `src/lib/mock-data.ts`
- `supabase/migrations/*`

## How fallback mode works right now

- routes now load through `src/lib/repositories/board-queries.ts`
- board queries try Supabase first
- if a workspace is missing or a Supabase query fails, the code falls back to `src/lib/mock-data.ts`

## How to switch from fallback mode to DB-first mode

1. set the required Supabase env vars
2. run `supabase/migrations/0001_initial_mvp_schema.sql`
3. insert workspace, channel, member, context, task, and message rows
4. load the existing board routes
5. once the database path is stable, remove the mock-data fallback from `board-queries.ts`

## Intentional TODOs left for later milestones

- optimize the board hub query path to avoid N+1 hydration
- replace empty database-backed `nextMoves` with structured AI outputs
- project approval decisions into task status/history UI more fully
- remove the mock-data compatibility layer after real data is seeded
