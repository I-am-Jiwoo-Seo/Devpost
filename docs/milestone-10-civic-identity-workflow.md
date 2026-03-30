# Milestone 10: Civic-backed Workflow Identity

This milestone adds real Civic-backed identity to the workflow layer without redesigning the board or drawer.

## Required environment variables

- `NEXT_PUBLIC_CIVIC_CLIENT_ID`
  - used by the Civic Next.js plugin and provider
- optional alias: `CIVIC_AUTH_CLIENT_ID`
  - if set, it is treated the same as `NEXT_PUBLIC_CIVIC_CLIENT_ID`

## Routing and session flow

- Civic auth route handler lives at:
  - `src/app/api/auth/[...civicauth]/route.ts`
- Civic provider is mounted in:
  - `src/app/layout.tsx`
- Next.js Civic plugin is configured in:
  - `next.config.ts`

The app shell now exposes a lightweight Civic sign-in / sign-out control. The SDK manages the session cookies, and server routes use that session for protected task mutations.

## Backend verification

- Server-side auth helper:
  - `src/lib/auth/get-current-user.ts`
- It uses:
  - `getTokens()` / `getUser()` from `@civic/auth/nextjs`
  - `verify()` from `@civic/auth-verify`

Protected mutations now require a valid Civic user:

- `POST /api/tasks/[taskId]/execute`
- `POST /api/tasks/[taskId]/dismiss`
- `POST /api/tasks/[taskId]/decision`

Unauthenticated requests return `401`.

## Task ownership and filtering

Board hydration now prefers the signed-in Civic user as the current user context when filtering user-relevant tasks. If no Civic session exists, the older env-based fallback still works.

Analyze also prefers the signed-in Civic identity for user-aware task extraction.

## Actor persistence

Execute and dismiss no longer use the anonymous manual reviewer placeholder.

They now persist the real Civic user into:

- `approval_decisions.actor_id`
- `task_timeline_events.actor_id`
- `task_timeline_events.actor_label`

## Migration

Run:

- `supabase/migrations/0005_task_timeline_actor_identity.sql`

This adds nullable `actor_id` to `task_timeline_events`.

## Local testing

1. Set `NEXT_PUBLIC_CIVIC_CLIENT_ID` in `.env.local`
2. Restart `npm run dev`
3. Sign in with Civic from the app shell
4. Open a board with `waiting_approval` tasks
5. Accept or reject a task
6. Confirm:
   - the API no longer accepts anonymous task mutations
   - `approval_decisions.actor_id` stores the Civic user id
   - `task_timeline_events.actor_id` stores the Civic user id
   - the drawer timeline shows the signed-in user label
