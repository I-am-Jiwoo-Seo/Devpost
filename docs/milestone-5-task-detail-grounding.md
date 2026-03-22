# Milestone 5: Task Detail Grounding

## What changed
- Board hydration now carries real source evidence and persisted timeline events into the task drawer.
- Source grounding remains based on `task_source_links` joined back to `discord_messages`.
- New analysis-created tasks now write initial `task_timeline_events` rows so the detected-stage drawer has persisted history immediately.

## How task detail loads now
1. The board page hydrates tasks from Supabase through `src/lib/repositories/board-queries.ts`.
2. Task records, source links, timeline events, artifacts, and linked Discord messages are loaded from the existing repository layer.
3. `src/lib/mappers/board-mappers.ts` maps those records into the existing drawer-facing `Task` shape.
4. Clicking a task card opens the existing drawer with real DB-backed:
   - title
   - status
   - priority
   - confidence
   - AI reasoning
   - why it matters
   - source messages
   - timeline events

## How source grounding works
- `task_source_links` stores the task-to-message relationship.
- `discord_messages` provides the message author, channel, timestamps, normalized content, and raw payload.
- Source links are deduped before write.
- Invalid links are skipped when:
  - the task row does not exist
  - the message row does not exist
  - the task and message do not belong to the same workspace

## How timeline events work
- `task_timeline_events` is used as-is from the existing schema.
- Milestone 5 now writes at least:
  - `Task detected from analysis`
  - `Analysis run completed`
- The detected-stage drawer now shows persisted timeline entries even before approval/execution exists.

## UI behavior
- Source messages show a real empty state when no evidence is linked.
- Timeline shows a real empty state when no events exist.
- Next moves show a real empty state instead of implying fake persisted actions.

## Schema assumptions
- No migration is required for this milestone.
- The existing tables are used directly:
  - `tasks`
  - `task_source_links`
  - `discord_messages`
  - `task_timeline_events`
  - `task_artifacts`
