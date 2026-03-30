# Milestone 6: Approval Workflow Persistence

## What changed
- Approval actions now persist through `POST /api/tasks/[taskId]/decision`.
- Each approval or rejection writes a real row to `approval_decisions`.
- The related task row is updated durably in `tasks`.
- A decision timeline event is written to `task_timeline_events`.
- The board and drawer update immediately on success and then reconcile from the server refresh.

## Decision storage
- Route handler:
  - `src/app/api/tasks/[taskId]/decision/route.ts`
- Service:
  - `src/lib/tasks/decide-task.ts`
- Repository writes:
  - `src/lib/repositories/approvals.ts`
  - `src/lib/repositories/tasks.ts`

## Status transitions
- Existing repo statuses are preserved:
  - `waiting -> in_execution` on approve
  - `waiting -> detected` on reject
- No new workflow enum values or board columns were introduced.

## Timeline behavior
- Every real decision writes one durable event:
  - `Task approved`
  - `Task rejected`
- The drawer timeline reads those persisted rows through the existing board hydration path.

## UI behavior
- The existing approve/reject buttons are now backed by the real mutation.
- Buttons are disabled while a decision is in flight.
- On success, the task moves to the correct board column immediately in the client state and then refreshes from Supabase.
- Errors are surfaced lightly in the board workflow area and the drawer approval section.

## Schema assumptions
- No migration is required for this milestone.
- The existing `approval_decisions` table is used as-is.
- Until auth exists, decisions use a placeholder manual actor id for compatibility with later auth/Civic milestones.
