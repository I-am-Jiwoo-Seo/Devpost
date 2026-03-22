# Milestone 7: Execute / Dismiss Workflow

## Simplified board state model

The visible task workflow is now:

- `waiting_approval`
- `executed`
- `dismissed`

`waiting_approval` is the review queue. These tasks are already DB-backed proposals and should not be treated as a separate "detected" board stage in the UI.

## Main mutation entrypoints

Server-side task actions now live at:

- `POST /api/tasks/[taskId]/execute`
- `POST /api/tasks/[taskId]/dismiss`

Compatibility code for the older approval decision route still exists in `src/lib/tasks/decide-task.ts`, but the board and drawer now call the execute/dismiss endpoints directly.

## Review and execution behavior

Accepting a task from the waiting-for-approval queue now does all of the following in one server-side flow:

1. validates the task is currently `waiting_approval`
2. writes an `approval_decisions` row with `status = approved`
3. uses Gemini to generate an execution checklist
4. stores the checklist in `task_artifacts`
5. updates the task status to `executed`
6. writes timeline events for review acceptance and artifact generation

Rejecting a task now:

1. validates the task is currently `waiting_approval`
2. writes an `approval_decisions` row with `status = rejected`
3. updates the task status to `dismissed`
4. writes a dismissal timeline event

Dismissal is not deletion. The task row, evidence, and timeline remain available in the drawer.

## Gemini artifact generation

Execution checklist generation is implemented in:

- `src/lib/tasks/generate-task-artifact.ts`

It uses the existing server-only Gemini integration and produces a persisted checklist artifact for the task. The executed card and drawer then read from the stored artifact and `execution_status`.

## Analyze flow adjustment

New AI-created tasks are now persisted with:

- `status = waiting_approval`

The analyze flow no longer creates fresh tasks in an old detected-stage status.

## Local testing

1. Run `npm run dev`
2. Open a board with at least one `waiting_approval` task
3. Click a task card to open the drawer
4. Use `Accept` to execute it and confirm:
   - the task moves to `executed`
   - an artifact is created in `task_artifacts`
   - timeline events are added
5. Use `Reject` on another `waiting_approval` task and confirm:
   - the task moves to `dismissed`
   - the task still exists in the database
   - the drawer shows the persisted history

## Schema assumptions

This milestone assumes the existing tables are already present:

- `tasks`
- `approval_decisions`
- `task_timeline_events`
- `task_artifacts`

No migration was required for this workflow refactor.
