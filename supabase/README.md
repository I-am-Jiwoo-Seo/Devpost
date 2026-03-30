# Supabase Backend Foundation

## Included in Milestone 1

This folder contains the starter SQL schema for the first backend foundation milestone.

Current migration:

- `migrations/0001_initial_mvp_schema.sql`

## Tables created

- `workspaces`
- `workspace_channels`
- `workspace_members`
- `workspace_context`
- `context_goals`
- `channel_roles`
- `discord_messages`
- `analysis_runs`
- `tasks`
- `task_source_links`
- `task_timeline_events`
- `approval_decisions`
- `task_artifacts`

## Migration order

Run the migrations in filename order:

1. `0001_initial_mvp_schema.sql`

Future milestones should continue with `0002_*`, `0003_*`, and so on.

## What later milestones will add

Milestone 2 should add:

- development seed data
- richer board summary queries
- removal or reduction of the mock-data fallback path

Milestone 3 should add:

- Discord ingestion tables/fields as needed
- Gemini analysis persistence details
- Civic/RLS policy work
- provider-specific indexes and operational tables if required

## Relationship to current mock data

The UI still falls back to `src/lib/mock-data.ts` when the database does not have the requested board data yet. The migration schema is the first step toward replacing that demo source with persisted rows.

The current mapping strategy is:

- prototype `Board` UI shape stays unchanged
- repositories load canonical table records
- `src/lib/mappers/board-mappers.ts` converts DB/domain records into the existing UI view model

Once database rows exist for a workspace, the route-level loaders can serve that workspace without changing the UI components.
