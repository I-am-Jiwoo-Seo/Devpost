# AlterMind

AlterMind is a Slack-driven project operations workspace built with Next.js, Supabase, Civic Auth, and AI-assisted workflow analysis.

## Local Development

1. Copy `.env.example` to `.env.local`.
2. Fill in your Supabase, Slack, Civic, and AI keys.
3. Install dependencies with `npm install`.
4. Run the app with `npm run dev`.
5. Open `http://localhost:3000/boards`.

## Board Permissions

Each board now has its own permission policy in `workspace_context.permission_policy`.

- The Permissions section lives in `Add Context` for each board.
- Policies are board-scoped, so one board can stay suggest-only while another can post to Slack or create Google events.
- Old boards default to a conservative policy:
  - read/history enabled
  - drafts allowed
  - direct execution disabled
  - suggest-only enabled

### Civic MCP configuration

- Set `CIVIC_MCP_URL` for the global default Civic MCP endpoint.
- Set `CIVIC_TOKEN` for server-side Civic MCP access.
- A board can optionally store its own MCP URL override in the Add Context → Permissions section.

When checking whether an agent action is allowed, use the board permission helpers in:

- `src/lib/boards/permission-policy.ts`
- `src/lib/boards/permission-enforcement.ts`

Current meeting workflow routes already enforce these board-level checks before reading channel context or executing Google/Slack actions.

### Civic live execution gateway

Board permissions are only the first gate. Live actions now flow through the centralized Civic execution service in:

- `src/lib/civic/execution.ts`
- `src/lib/civic/mcp-client.ts`
- `src/lib/civic/tool-mapping.ts`
- `src/lib/civic/meeting-actions.ts`

How it works:

- the board route key resolves the saved board policy and effective Civic MCP URL
- server-side execution checks the board policy again before every live action
- suggest-only mode blocks live execution even if a matching Civic tool exists
- allowed actions are forwarded to Civic MCP using the board's effective MCP URL
- if Civic requires user authorization, the service returns a normalized result with the authorization URL instead of silently failing

Current live actions routed through Civic:

- `create_calendar_event`
- `draft_email`
- `send_email`
- `send_channel_message`

The old local testing env flow using `CIVIC_DEV_GRANTED_PERMISSIONS` and `CIVIC_PERMISSION_REQUEST_URL` is no longer part of the live execution path.

## Meeting Agent Milestones

### Milestone 1: Meeting plan runtime

Milestone 1 adds a Vercel AI SDK-powered meeting-plan runtime that turns Slack context into a structured draft plan without executing real calendar, email, or Civic-gated side effects.

Main files:

- API route: `src/app/api/agent/meeting-plan/route.ts`
- Agent runtime: `src/lib/agents/meeting-agent.ts`
- Tool contracts: `src/lib/agents/tools/*`
- Schemas: `src/lib/agents/schemas/meeting-plan.ts`
- Board panel: `src/components/boards/meeting-plan-panel.tsx`

### Milestone 2: Civic permission gating

Milestone 2 makes permissions first-class for agent actions.

What it adds:

- canonical permission registry in `src/lib/permissions/permissions.ts`
- deterministic policy evaluation in `src/lib/permissions/policy.ts`
- Civic authorization service with safe dev fallback in `src/lib/civic/permissions.ts`
- permission evaluation API at `POST /api/permissions/evaluate`
- gated mock action execution at `POST /api/agent/tool-execute`
- meeting-plan UI showing requested, granted, and missing permissions

### Civic permission env vars

These legacy fallback vars are only relevant to the older local permission-evaluation path. They are not used by the live board-scoped Civic MCP execution gateway.

- `NEXT_PUBLIC_CIVIC_CLIENT_ID`
- `CIVIC_PERMISSION_MODE`
  - `dev_fallback` for local development
  - `civic_live` reserved for future live Civic authorization lookup
- `CIVIC_DEV_GRANTED_PERMISSIONS`
  - comma-separated permission ids for local testing
- `CIVIC_PERMISSION_REQUEST_URL`
  - optional URL for a future Civic authorization request flow

### Supported permission ids

- `google.calendar.create_event`
- `google.calendar.read_availability`
- `gmail.compose_draft`
- `gmail.send_email`

### Local permission testing

1. Sign out of Civic and verify the meeting-plan panel shows sign-in required.
2. Sign in with Civic and leave `CIVIC_DEV_GRANTED_PERMISSIONS` empty to verify actions are blocked.
3. Set:

```env
CIVIC_DEV_GRANTED_PERMISSIONS=google.calendar.create_event,gmail.compose_draft
```

4. Restart `npm run dev` and regenerate the meeting plan.
5. Confirm:
   - calendar event and draft email actions become available
   - send email remains blocked
6. Try the action buttons. They stay mocked in Milestone 2, but permission checks are enforced.

### Milestone 3: Google execution

Milestone 3 turns the mocked meeting actions into real Google-backed execution for connected users.

What it adds:

- Google OAuth account connection routes at `src/app/api/google/oauth/start/route.ts` and `src/app/api/google/oauth/callback/route.ts`
- Google account status route at `src/app/api/google/status/route.ts`
- encrypted Google token persistence in `public.google_account_connections`
- real adapters in:
  - `src/lib/google/calendar.ts`
  - `src/lib/google/gmail.ts`
  - `src/lib/google/status.ts`
- real action execution through `POST /api/agent/tool-execute`

Google env vars:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `GOOGLE_TOKEN_ENCRYPTION_KEY`

Required Google APIs:

- Google Calendar API
- Gmail API

Local Google setup:

1. Create an OAuth 2.0 Web application in Google Cloud.
2. Add this redirect URI:

```text
http://localhost:3000/api/google/oauth/callback
```

3. Enable the Google Calendar API and Gmail API for the same project.
4. Apply `supabase/migrations/0007_google_account_connections.sql`.
5. Restart `npm run dev`.

Local Google flow:

1. Sign in with Civic.
2. Draft a meeting plan from a Slack-backed board.
3. Use the new Google readiness card to connect a Google account.
4. Re-draft the meeting plan or retry the action.
5. Confirm:
   - `Create event` creates a real Calendar event
   - a Google Meet link is attached when available
   - `Draft email` creates a real Gmail draft
   - `Send email` remains separately blocked until both Civic permission and Google send scope are present

### Milestone 5: Demo mode and workflow polish

Milestone 5 makes the meeting workflow demo-ready without changing the core product scope.

What it adds:

- explicit demo mode with clear simulated-output labels
- quick-start demo scenarios in the meeting workflow panel
- workflow run summaries and dev-safe debug surfaces
- more resilient execution handling and clearer partial-success messaging

Demo mode env vars:

- `NEXT_PUBLIC_ALTERMIND_DEMO_MODE`
- `NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW`
- `ALTERMIND_PROVIDER_TIMEOUT_MS`

Real mode vs demo mode:

- Real mode:
  - `NEXT_PUBLIC_ALTERMIND_DEMO_MODE=0`
  - uses real Slack, Civic, and Google integrations
- Demo mode:
  - `NEXT_PUBLIC_ALTERMIND_DEMO_MODE=1`
  - keeps the same UI and workflow path, but selected demo scenarios can simulate provider results
  - simulated steps are always labeled in the UI

Recommended final demo fixture:

- Use `Run happy path`
- It shows the clearest end-to-end story:
  - Slack request detected
  - meeting plan drafted
  - permissions/readiness shown
  - approval given
  - Calendar event and Meet created
  - Gmail draft prepared

Fallback demo fixtures:

- `Run missing permission case`
  - use if you want to emphasize Civic-scoped control
- `Run clarification case`
  - use if judges ask how the agent avoids over-automation
- `Run partial success case`
  - use if a provider fails live and you want to demonstrate resilience honestly

60-second demo script:

1. Open a Slack-backed board.
2. Click `Run happy path`.
3. Point to the drafted meeting plan and the scoped permissions.
4. Click `Approve and run`.
5. Show the execution timeline and final output cards.
6. Close by noting that send-email remains separately permissioned.

2-minute demo script:

1. Start on the board and explain that the source signal came from Slack.
2. Launch `Run happy path`.
3. Show the approval summary:
   - detected intent
   - attendees
   - proposed time
   - rationale
4. Show the preflight section:
   - Civic permissions
   - Google readiness
   - blocked vs available actions
5. Click `Approve and run`.
6. Walk the timeline:
   - signal detected
   - plan drafted
   - permissions checked
   - Google checked
   - event created
   - Meet attached
   - Gmail draft created
7. End on the recap and output cards.
8. If needed, switch to `Run partial success case` to show honest fallback handling.

Last-mile demo notes:

- Keep one Google-connected account ready before presenting.
- If a live provider fails, switch to demo mode and use the labeled happy-path or partial-success scenario.
- The workflow debug panel is only intended for internal/dev use.

## Deployment and launch

### Environment separation

AlterMind now supports separate development, preview, and production deployments.

- Development:
  - local `.env.local`
  - demo mode can be enabled for fixture-driven flows
- Preview:
  - use preview-specific `ALTERMIND_APP_URL`
  - configure preview callback URLs for Google if you plan to test OAuth there
- Production:
  - disable demo mode unless you explicitly intend to keep an internal rehearsal environment
  - use production-specific Google and Civic callback settings

Environment variable changes on Vercel require a redeploy before they take effect.

### Production-focused env vars

- `ALTERMIND_APP_URL`
- `ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION`
- `ALTERMIND_PRIVACY_POLICY_URL`
- `ALTERMIND_SUPPORT_EMAIL`
- `ALTERMIND_PROVIDER_TIMEOUT_MS`

Recommended defaults:

```env
NEXT_PUBLIC_ALTERMIND_DEMO_MODE=0
NEXT_PUBLIC_ALTERMIND_DEBUG_WORKFLOW=0
ALTERMIND_ALLOW_DEMO_MODE_IN_PRODUCTION=0
ALTERMIND_PROVIDER_TIMEOUT_MS=20000
```

### Launch verification

Run these before shipping:

```bash
npm run typecheck
npm run lint
npm run verify:launch
```

Internal readiness endpoint:

```text
GET /api/internal/provider-readiness
```

It returns:

- deployment/demo-mode state
- Slack readiness
- Civic readiness
- Google readiness
- meeting-agent readiness
- launch warnings such as redirect mismatch risk or demo mode enabled in production

### Manual Google Cloud checks

For each environment you deploy:

1. Add the exact redirect URI used by that environment.
2. Enable:
   - Google Calendar API
   - Gmail API
3. Confirm the OAuth consent screen is configured appropriately for your launch stage.
4. If you use sensitive Gmail scopes beyond internal testing, confirm whether Google verification is required before wider release.
5. Keep preview and production OAuth clients or redirect URIs clearly separated.

### Manual Civic checks

1. Confirm the correct `NEXT_PUBLIC_CIVIC_CLIENT_ID` is configured per environment.
2. Ensure the deployed domain is allowlisted in Civic.
3. Verify that protected workflow actions reject unauthenticated users in preview and production.
4. If you move beyond `dev_fallback`, replace the local Civic permission fallback with the live authorization lookup flow.

### Production notes

- Demo fixtures are blocked automatically when demo mode is disabled.
- Duplicate workflow/tool submissions are guarded with execution locks.
- Google token refresh failures now surface reconnect guidance instead of opaque provider errors.
- Provider write steps do not blindly retry; retry logic is reserved for safe transient operations like token refresh or profile reads.

## Existing Workflow Features

The existing board flow still supports:

- Slack history sync/backfill
- AI task extraction
- Civic-authenticated execute/dismiss task actions
- Board-first task review and drawer detail
