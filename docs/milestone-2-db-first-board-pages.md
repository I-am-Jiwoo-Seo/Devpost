# Milestone 2 DB-First Board Pages

## What changed

- `/boards` now reads through `src/lib/repositories/board-queries.ts` via `getBoardsForPage()`
- `/boards/[boardId]` now reads through `getBoardForPage(boardId)`
- `/boards/[boardId]/context` now reads through `getBoardContextForPage(boardId)`
- `/boards/[boardId]/people` now reads through `getBoardPeopleForPage(boardId)`
- the route-facing read facade is centralized in `src/lib/repositories/board-queries.ts`
- board URLs remain slug-compatible by mapping DB workspaces to the existing UI board id shape
- client components no longer depend on `src/lib/mock-data.ts` for board selectors/stats helpers

## Schema-to-code mismatches reconciled

These were handled in code, not by changing the schema:

- normalized DB tables vs nested UI `Board` shape
  - solved in `src/lib/mappers/board-mappers.ts`
- snake_case Supabase columns vs camelCase app contracts
  - solved in the repository row mappers
- route params using board slugs like `ai-encode-hackathon`
  - solved by `getWorkspaceByRouteKey()` and slug projection in the board mapper
- board card/task stats formerly relying on helpers colocated with demo data
  - solved by moving those selectors into `src/lib/board-selectors.ts`
- partial related data such as no tasks, no context, or no members
  - solved with safe defaults and empty collections in the DB-backed mapper path

## Was a schema patch needed?

No. The existing schema was already sufficient for Milestone 2.

No migration was added for this milestone because the friction points were all better solved in:

- repository row mapping
- route-key lookup helpers
- board view-model mapping
- centralized fallback behavior

## Which pages are now DB-first

- `src/app/boards/page.tsx`
- `src/app/boards/[boardId]/page.tsx`
- `src/app/boards/[boardId]/context/page.tsx`
- `src/app/boards/[boardId]/people/page.tsx`

These pages now try Supabase-backed repository reads first and only fall back to demo data when the database cannot provide a usable board.

## Where fallback still happens

Fallback is centralized inside `src/lib/repositories/board-queries.ts`.

Current fallback rules:

- `/boards`
  - falls back to demo boards if no workspaces exist in Supabase
  - falls back to demo boards if all workspace hydrations fail
- `/boards/[boardId]`
  - falls back to demo board data if the workspace route key is not found in Supabase
  - falls back to demo board data if the Supabase hydration fails for that board
- `/boards/[boardId]/context`
  - same fallback as the board page
- `/boards/[boardId]/people`
  - same fallback as the board page

## Minimal DB rows needed

For a minimal DB-first board page, you only need:

1. one row in `workspaces`

Optional but supported:

- rows in `workspace_channels`
- rows in `workspace_members`
- one row in `workspace_context`
- rows in `context_goals`
- rows in `channel_roles`
- rows in `tasks`
- rows in `task_source_links`
- rows in `discord_messages`
- rows in `task_timeline_events`
- rows in `task_artifacts`
- rows in `approval_decisions`

The board can still render when most of those optional tables are empty.

## Route key compatibility

The app still supports existing route params like:

- `ai-encode-hackathon`
- `seg-group-project`
- `data-science-coursework`

Database-backed boards should use the workspace `slug` as the route-facing board id. The UI mapper now projects `workspace.slug` into the current `Board.id` field so links remain stable.

## What remains fake

- mock/demo board fallback still exists
- task next-moves are still empty in the DB-backed path
- no Discord sync yet
- no Gemini analysis yet
- no Civic/auth yet
- no seed-heavy dev flow was added

## What Milestone 3 should build next

- remove or shrink the demo fallback path after real workspaces exist
- add richer DB-first task hydration and summary queries
- add integration-specific data sources after the board pages are stable
