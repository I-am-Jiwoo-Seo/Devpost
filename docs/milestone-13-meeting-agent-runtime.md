# Milestone 1: Meeting Agent Runtime Foundation

This milestone adds the first agent runtime slice for AlterMind's Slack-driven MVP.

## What is included

- A server-side meeting agent built on the Vercel AI SDK
- Strict Zod schemas for request, context, and meeting-plan output
- A reusable Slack context loader that reads from the existing stored message pipeline
- Mock tool contracts for future Calendar, Gmail, and Civic-gated actions
- A single API route at `POST /api/agent/meeting-plan`
- A board panel that drafts and displays meeting plans
- Local development fixtures for meeting / unclear / no-action conversations

## Runtime design

The orchestration flow is:

1. `readSlackContext`
2. `proposeMeeting`
3. return a validated `MeetingPlanResponse`

Only the first two tools are used in Milestone 1. Side-effectful tools are present as mocks only:

- `createCalendarEvent`
- `draftAgendaEmail`
- `sendAgendaEmail`

Each tool definition includes:

- name
- description
- input schema
- output schema
- `requiresPermissions`
- implementation

That shape is intended to make Civic gating easy to add in Milestone 2.

## Env vars

Required for the meeting agent:

- `AI_GATEWAY_API_KEY`
- `MEETING_AGENT_MODEL` (optional, defaults to `openai/gpt-5.2`)

Existing app env remains required for:

- Supabase
- Slack bot access
- Civic auth

## API usage

### Workspace-backed analysis

```json
{
  "workspaceId": "<workspace-id-or-slug>"
}
```

Optional filters:

- `channelId`
- `threadId`
- `messageIds`
- `limit`

### Inline message testing

```json
{
  "messages": [
    {
      "id": "m1",
      "channelId": "ch1",
      "channelName": "launch-war-room",
      "authorDisplayName": "Jiwoo",
      "slackUserId": "U123",
      "content": "Can we do a quick sync tomorrow?",
      "timestamp": "2026-03-21T10:00:00.000Z",
      "createdAt": "2026-03-21T10:00:00.000Z"
    }
  ]
}
```

### Fixture testing

```json
{
  "fixtureId": "obvious_meeting_request"
}
```

Available fixture ids:

- `obvious_meeting_request`
- `needs_clarification`
- `no_action`

## UI entrypoint

The meeting-plan draft surface lives on the board page in `MeetingPlanPanel`.

It shows:

- intent
- confidence
- title
- attendees
- proposed time
- agenda items
- rationale
- required permissions
- missing information
- source messages
- draft-only notice for mocked actions

## Milestone 2 follow-up

The next milestone should wrap side-effectful tools with Civic permission checks and replace the mocks with real adapters for:

- Google Calendar event creation
- agenda draft generation via Gmail or internal mail composition
- email sending
- explicit approval / denial handling per tool call
