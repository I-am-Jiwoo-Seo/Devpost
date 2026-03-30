# Milestone 14: Civic Permission Gating for Agent Actions

This milestone adds deterministic permission evaluation and Civic-scoped access controls around the Slack meeting-plan agent.

## What is included

- A canonical permission registry for agent capabilities
- Deterministic policy helpers for tool permission evaluation
- A Civic authorization service with safe dev fallback behavior
- A permission evaluation API route
- A gated meeting-tool execution route
- Meeting-plan UI updates showing:
  - requested permissions
  - granted permissions
  - missing permissions
  - available actions
  - blocked actions
  - current authorization mode

## Permission registry

Defined in `src/lib/permissions/permissions.ts`.

Current supported permission ids:

- `google.calendar.create_event`
- `google.calendar.read_availability`
- `gmail.compose_draft`
- `gmail.send_email`

Each permission includes:

- label
- description
- risk level
- category
- related tools

## Authorization modes

The Civic authorization service in `src/lib/civic/permissions.ts` exposes four modes:

- `civic_live`
- `dev_fallback`
- `unauthenticated`
- `disabled`

### Current local-safe behavior

This repo currently defaults to `dev_fallback` unless configured otherwise.

In `dev_fallback` mode:

- the user must still be authenticated with Civic for sensitive actions
- granted permissions come only from `CIVIC_DEV_GRANTED_PERMISSIONS`
- the UI clearly states that this is not production authorization
- no missing permissions are silently auto-granted

In `civic_live` mode:

- the architecture is ready for a real Civic authorization lookup
- this repo does not yet include a live permission retrieval client
- permissions therefore resolve to none until Milestone 3 wires the real provider

## Routes

### Evaluate permissions

`POST /api/permissions/evaluate`

Request body can include:

- `permissions: string[]`
- `tools: ("createCalendarEvent" | "draftAgendaEmail" | "sendAgendaEmail")[]`

### Execute a gated meeting action

`POST /api/agent/tool-execute`

Request body:

- `toolName`
- `plan`

Behavior:

- requires a valid Civic-authenticated user
- checks missing permissions deterministically
- returns `blocked` when authorization is missing
- returns `not_executed` with a mock note when the action is allowed but still mocked

## Local testing

### No grants

```env
CIVIC_PERMISSION_MODE=dev_fallback
CIVIC_DEV_GRANTED_PERMISSIONS=
```

Expected result:

- meeting plan drafts successfully
- next actions show as blocked
- action buttons remain disabled

### Partial grants

```env
CIVIC_PERMISSION_MODE=dev_fallback
CIVIC_DEV_GRANTED_PERMISSIONS=google.calendar.create_event,gmail.compose_draft
```

Expected result:

- create calendar event: available
- draft agenda email: available
- send agenda email: blocked

### All grants

```env
CIVIC_PERMISSION_MODE=dev_fallback
CIVIC_DEV_GRANTED_PERMISSIONS=google.calendar.create_event,gmail.compose_draft,gmail.send_email
```

Expected result:

- all listed actions are available
- action execution still returns mocked `not_executed` results until Milestone 3

## Milestone 3 boundary

Milestone 3 should add:

- Google OAuth/account linking
- real Google Calendar adapter
- real Gmail draft/send adapters
- real Civic authorization request/grant flow
- optional audit persistence for granted/denied tool executions
