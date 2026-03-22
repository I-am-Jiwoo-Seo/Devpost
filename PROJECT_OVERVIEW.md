# 1. Project Summary

## What this app currently is

This repository is a single Next.js app named `altermind` that presents an AI-assisted operations dashboard for Discord-based teams. The core product concept shown by the UI is:

1. ingest Discord discussion,
2. detect actionable work from that discussion,
3. require human approval for sensitive or decision-oriented items,
4. support execution with reasoning, timelines, suggested next moves, and generated artifacts.

The current implementation is best described as a polished front-end prototype with a coherent domain model and seeded demo data, but without real backend integration.

## Main user-facing flow

The existing flow visible in the code is:

1. `/` redirects to `/boards`.
2. `/boards` shows a board hub of Discord workspaces.
3. Clicking a board opens `/boards/[boardId]`, which shows a kanban workflow grouped into `Detected`, `Waiting for Approval`, and `In Execution`.
4. Clicking a task opens a detailed right-hand drawer with:
   - AI reasoning
   - why the task matters
   - grounded source messages
   - approval timeline
   - suggested actions
   - execution outputs
5. Context can be edited at `/boards/[boardId]/context`.
6. People can be edited at `/boards/[boardId]/people`, although this route is not linked from the active navigation.

## Major screens/features already present

- Board hub with filter chips and workspace cards: `src/app/boards/page.tsx`, `src/components/boards/boards-hub.tsx`
- Board detail page with workflow board: `src/app/boards/[boardId]/page.tsx`, `src/components/boards/board-view.tsx`
- Kanban columns by workflow stage: `src/components/kanban/*`
- Task detail drawer with lifecycle sections: `src/components/task/task-detail-drawer.tsx`
- Context editing page with generated AI understanding panel: `src/components/context/context-form.tsx`
- People editing page for team roles/focus: `src/components/people/people-form.tsx`

## Current maturity level

- UI maturity: strong
- Information architecture maturity: strong
- Domain modeling maturity: moderate
- Integration maturity: very low
- Backend maturity: absent in this repo

Practical assessment: the UI is ready to become an integration target, but the app is still almost entirely mock-driven. There is no real Discord sync, no real auth, no real AI call path, no real persistence, and no API/server action layer.

# 2. Tech Stack Detected

All of the following are based on actual files in the repo.

| Area | Detected |
| --- | --- |
| Framework | Next.js `16.2.0` using App Router, from `src/app/*` and `package.json` |
| Rendering model | Server component route files by default, with client components marked via `"use client"` |
| Language | TypeScript, strict mode enabled in `tsconfig.json` |
| React | React `19.2.4` |
| Styling | Tailwind CSS v4 via `@tailwindcss/postcss`, global theme variables in `src/app/globals.css` |
| UI primitives | shadcn-style setup via `components.json`, `class-variance-authority`, `radix-ui`, `@radix-ui/react-dialog` |
| Icons | `lucide-react` |
| Markdown rendering | `react-markdown` |
| State management | Local component state only: `useState`, `useMemo`, `useEffect`, `useRef`; no Redux, Zustand, Jotai, or React Context found |
| Backend approach | No real backend in-app yet; route files import local mock data synchronously |
| Database-related tooling | `@supabase/supabase-js` is installed in `package.json` but unused in `src/*` |
| Auth-related tooling | No auth implementation found; no NextAuth/Auth.js/Civic SDK usage found |
| AI-related tooling | `openai` and `zod` are installed but unused in `src/*`; no Gemini code found |
| External integrations present in code | None actually wired in `src/*` |
| Build/deploy | Standard Next scripts in `package.json`; default `next.config.ts`; Vercel-style starter setup implied |
| Linting | ESLint 9 with `eslint-config-next` in `eslint.config.mjs` |

## Important non-findings

The repo does **not** currently contain:

- `src/app/api/*` route handlers
- server actions using `"use server"`
- fetch calls
- environment variable usage
- Supabase client initialization
- Discord SDK/client code
- Gemini SDK/client code
- Civic SDK/client code
- database migrations or schema files
- dedicated `hooks`, `services`, `utils`, or `types` folders outside `src/lib`

# 3. Folder / Architecture Overview

## Top-level repo shape

The actual git repo root is `altermind/` because it contains `.git`, `package.json`, and `src/`.

## `src/app`

Responsible for route entrypoints and global app shell setup.

- `src/app/layout.tsx`
  - Root layout
  - loads Geist fonts
  - defines app metadata
  - imports `globals.css`
- `src/app/page.tsx`
  - redirects `/` to `/boards`
- `src/app/boards/page.tsx`
  - board hub route
- `src/app/boards/[boardId]/page.tsx`
  - individual board route
- `src/app/boards/[boardId]/context/page.tsx`
  - board context editing route
- `src/app/boards/[boardId]/people/page.tsx`
  - board people editing route

There are no API routes, no route handlers, and no nested route groups.

## `src/components`

Responsible for all UI composition.

Subfolders:

- `src/components/layout`
  - app shell and reusable page header
- `src/components/boards`
  - board hub, board cards, board header, board dashboard, board view
- `src/components/kanban`
  - kanban board and columns
- `src/components/task`
  - task cards, task drawer, timeline, suggested actions, source trace UI
- `src/components/context`
  - context form page content
- `src/components/people`
  - people form page content
- `src/components/ui`
  - low-level button/card/input/badge/etc.

## `src/lib`

Responsible for shared types, helper utilities, and the entire current data source.

- `src/lib/types.ts`
  - current UI/domain type definitions
- `src/lib/utils.ts`
  - formatting helpers and UI metadata maps for status/type/priority
- `src/lib/mock-data.ts`
  - all seeded boards, tasks, channels, members, timelines, actions, outputs, and selector helpers

This folder is currently standing in for what would normally be split into:

- domain types
- repositories/query functions
- integration clients
- data mappers
- server contracts

## `public`

Static assets.

- `public/website_bg.png`
  - actual page background image
- other SVGs are mostly starter/static assets and are not central to the current UX

## Missing but implied architecture areas

These folders do not exist yet, but the next phase will likely need them:

- `src/lib/supabase/*`
- `src/lib/discord/*`
- `src/lib/gemini/*`
- `src/lib/civic/*`
- `src/app/api/*`
- `supabase/migrations/*` or equivalent schema/migration location
- `src/types/*` or `src/lib/contracts/*` if types are split out cleanly

# 4. Route and Page Map

## Route: `/`

- File: `src/app/page.tsx`
- Purpose: entry redirect
- UI sections: none
- Important components used: none
- Current data source: none
- Integration state: simple redirect to `/boards`

## Route: `/boards`

- File: `src/app/boards/page.tsx`
- Purpose: board hub / workspace selection
- Important UI sections:
  - page header
  - board filters (`All`, `Active`, `Needs Approval`, `In Execution`)
  - grid of board cards
  - create-board card
- Important components:
  - `src/components/layout/app-shell.tsx`
  - `src/components/boards/boards-hub.tsx`
  - `src/components/boards/board-card.tsx`
- Current data source:
  - `getBoards()` from `src/lib/mock-data.ts`
- Integration state:
  - server route file, but data is local mock data
  - filtering is client-side only
  - `CreateBoardCard` has no creation logic

## Route: `/boards/[boardId]`

- File: `src/app/boards/[boardId]/page.tsx`
- Purpose: main board workflow view
- Important UI sections:
  - board header with Analyze CTA
  - workflow summary line
  - 3-column kanban board
  - task detail drawer
- Important components:
  - `src/components/layout/app-shell.tsx`
  - `src/components/boards/board-view.tsx`
  - `src/components/boards/board-header.tsx`
  - `src/components/boards/board-dashboard.tsx`
  - `src/components/kanban/kanban-board.tsx`
  - `src/components/task/task-detail-drawer.tsx`
- Current data source:
  - `getBoardById()` from `src/lib/mock-data.ts`
- Integration state:
  - server route file, but board payload is seeded in code
  - Analyze button is simulated with timeouts only
  - no persistence of task state, approval state, or analysis runs

### Seeded board ids currently supported by mock data

- `ai-encode-hackathon`
- `seg-group-project`
- `data-science-coursework`

## Route: `/boards/[boardId]/context`

- File: `src/app/boards/[boardId]/context/page.tsx`
- Purpose: define the project context AI should use
- Important UI sections:
  - header with back + save
  - large project overview textarea
  - context quality hint
  - AI understanding panel rendered from markdown
- Important components:
  - `src/components/context/context-form.tsx`
  - `src/components/ui/textarea.tsx`
- Current data source:
  - initial values from `board.context` in `src/lib/mock-data.ts`
- Integration state:
  - local editable state only
  - save is fake
  - generated AI understanding is template-driven, not model-driven

## Route: `/boards/[boardId]/people`

- File: `src/app/boards/[boardId]/people/page.tsx`
- Purpose: edit team roles/focus metadata
- Important UI sections:
  - header with back + save
  - editable list of team role rows
- Important components:
  - `src/components/people/people-form.tsx`
  - `src/components/ui/input.tsx`
- Current data source:
  - initial values from `board.context.teamRoles`
- Integration state:
  - local editable state only
  - save is fake
  - route exists but is not linked from `src/components/layout/app-shell.tsx` or `src/components/boards/board-header.tsx`

# 5. Component Inventory

## Layout

### `src/components/layout/app-shell.tsx`

- Purpose: persistent shell/navigation
- Used by:
  - `src/app/boards/page.tsx`
  - `src/app/boards/[boardId]/page.tsx`
  - `src/app/boards/[boardId]/context/page.tsx`
  - `src/app/boards/[boardId]/people/page.tsx`
- Logic level: light logic via `usePathname()` and contextual nav assembly
- Production readiness: visually production-ready; nav model incomplete because People is not linked

### `src/components/layout/page-header.tsx`

- Purpose: reusable header wrapper
- Used widely across hub/context/people/board header
- Logic level: presentational
- Production readiness: ready

## Board hub / workspace components

### `src/components/boards/boards-hub.tsx`

- Purpose: board list page with client-side filtering
- Used by: `src/app/boards/page.tsx`
- Logic level: light UI logic with `useState`
- Production readiness: ready for real data input; still assumes full board objects are already loaded

### `src/components/boards/board-card.tsx`

- Purpose: summary card for each workspace
- Used by: `src/components/boards/boards-hub.tsx`
- Logic level: moderate presentation logic
- Notes:
  - derives AI activity copy heuristically
  - computes stats using `getBoardStats`
  - `CreateBoardCard` is a placeholder because `onCreate` is optional and unused
- Production readiness: UI ready; data and creation behavior are placeholder

### `src/components/boards/board-header.tsx`

- Purpose: main board header with Analyze CTA
- Used by: `src/components/boards/board-view.tsx`
- Logic level: light UI logic
- Notes:
  - reflects `analysisState`
  - only links to Context, not People or channel management
- Production readiness: ready as an interaction surface; not connected

### `src/components/boards/board-dashboard.tsx`

- Purpose: wraps workflow summary, kanban board, and task drawer state
- Used by: `src/components/boards/board-view.tsx`
- Logic level: moderate client state (`selectedTask`)
- Production readiness: ready for real task payloads

### `src/components/boards/board-view.tsx`

- Purpose: client orchestration for board page
- Used by: `src/app/boards/[boardId]/page.tsx`
- Logic level: moderate client state
- Notes:
  - simulates analysis by toggling local state and timestamps
  - does not mutate board data or call a backend
- Production readiness: key insertion point for analysis integration

### `src/components/boards/board-hero.tsx`

- Purpose: alternate board hero with buttons for context/people/channels/messages/analyze
- Used by: no active imports found
- Logic level: mostly presentational
- Notes:
  - includes surfaced integration actions, but is currently dead code
  - only Context button actually links anywhere
- Production readiness: not part of the active app

## Kanban / workflow components

### `src/components/kanban/kanban-board.tsx`

- Purpose: groups tasks by status and renders columns
- Used by: `src/components/boards/board-dashboard.tsx`
- Logic level: light
- Production readiness: ready

### `src/components/kanban/kanban-column.tsx`

- Purpose: per-status workflow column
- Used by: `src/components/kanban/kanban-board.tsx`
- Logic level: presentational
- Production readiness: ready

## Task components

### `src/components/task/task-card.tsx`

- Purpose: compact task rendering for each workflow stage
- Used by: `src/components/kanban/kanban-column.tsx`
- Logic level: moderate presentation logic by task status
- Notes:
  - `Approve` and `Reject` buttons do not change state
  - opens drawer for details
- Production readiness: ready visually; task mutations missing

### `src/components/task/task-detail-drawer.tsx`

- Purpose: main task inspection surface
- Used by: `src/components/boards/board-dashboard.tsx`
- Logic level: high relative to repo size
- Important surfaces already prepared for integration:
  - AI reasoning
  - why-it-matters
  - source traceability
  - approval history
  - suggested actions
  - execution outputs/artifacts
- Production readiness: strongest integration-ready component in repo

### `src/components/task/source-message-list.tsx`

- Purpose: render source Discord-style evidence cards
- Used by: `task-detail-drawer`
- Logic level: light logic for highlight matching
- Production readiness: ready

### `src/components/task/next-moves-panel.tsx`

- Purpose: show suggested next actions
- Used by: `task-detail-drawer`
- Logic level: local simulated action state
- Notes:
  - explicitly labels actions as `UI only`
- Production readiness: placeholder interaction layer

### `src/components/task/timeline.tsx`

- Purpose: render timeline/history events
- Used by: `task-detail-drawer`
- Logic level: presentational
- Production readiness: ready

### `src/components/task/workflow-stepper.tsx`

- Purpose: visualize lifecycle stage
- Used by: `task-detail-drawer`
- Logic level: light
- Production readiness: ready

### `src/components/task/stage-accordion-section.tsx`

- Purpose: expandable sections in drawer
- Used by: `task-detail-drawer`
- Logic level: light
- Production readiness: ready

## Context / people forms

### `src/components/context/context-form.tsx`

- Purpose: edit board context and preview AI understanding
- Used by: `/boards/[boardId]/context`
- Logic level: moderate client state
- Notes:
  - save is fake
  - “AI understanding” is not AI-generated; it is a fixed markdown template chosen only by whether text exists
  - quality indicator is keyword/length heuristic only
- Production readiness: strong UI shell, placeholder intelligence/persistence

### `src/components/people/people-form.tsx`

- Purpose: edit members/roles/focus
- Used by: `/boards/[boardId]/people`
- Logic level: moderate client state
- Notes:
  - save is fake
- Production readiness: ready as an editing shell; backend missing

## UI primitives

Key primitives live under `src/components/ui/*`.

- `button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `textarea.tsx`, `empty-state.tsx`
  - production-usable
- `stat-pill.tsx`
  - no active usages found

# 6. Data Flow Overview

## Current source of truth

Everything meaningful currently flows from `src/lib/mock-data.ts`.

That file contains:

- 3 seeded boards
- 21 seeded tasks total
- seeded channels, members, context, goals, source messages, timelines, suggested actions, and outputs
- helper selectors such as:
  - `getBoards`
  - `getBoardById`
  - `getBoardStats`
  - `getTasksByStatus`
  - `getSelectedChannels`
  - `getTeamMember`

## Current route data flow

### Board hub

`src/app/boards/page.tsx`
-> imports `getBoards()`
-> passes boards to `src/components/boards/boards-hub.tsx`
-> `boards-hub` filters in the browser with local `useState`
-> each `BoardCard` computes its own stats from the full board object

### Board detail

`src/app/boards/[boardId]/page.tsx`
-> imports `getBoardById(boardId)`
-> passes board object to `src/components/boards/board-view.tsx`
-> `board-view` owns local analysis state only
-> `board-dashboard` owns selected task state only
-> `kanban-board` groups tasks by status
-> clicking a task opens `task-detail-drawer`

### Context page

`src/app/boards/[boardId]/context/page.tsx`
-> loads seeded board
-> `ContextForm` copies `board.context` into local component state
-> edits never leave component state

### People page

`src/app/boards/[boardId]/people/page.tsx`
-> loads seeded board
-> `PeopleForm` copies `board.context.teamRoles` into local component state
-> edits never leave component state

## State management locations

Local state only:

- `src/components/boards/boards-hub.tsx`
  - filter chip state
- `src/components/boards/board-view.tsx`
  - analysis simulation state
- `src/components/boards/board-dashboard.tsx`
  - selected task for drawer
- `src/components/context/context-form.tsx`
  - editable context + fake saving state
- `src/components/people/people-form.tsx`
  - editable people + fake saving state
- `src/components/task/next-moves-panel.tsx`
  - simulated action progress/completion
- `src/components/task/task-detail-drawer.tsx`
  - stage accordion state

## Hooks / context

- No custom hooks folder exists
- No React Context providers found
- No shared global store found

## Server vs client boundaries

Server components:

- route files under `src/app/*`
- they synchronously read local TS data and pass props down

Client components:

- `app-shell`
- `boards-hub`
- `board-view`
- `board-header`
- `board-dashboard`
- `task-detail-drawer`
- `next-moves-panel`
- `stage-accordion-section`
- `workflow-stepper`
- `context-form`
- `people-form`

## Fetch / API / mutations

None found.

- no `fetch(...)`
- no route handlers
- no server actions
- no mutation layer
- no persistence

This is the most important architectural fact for the next phase: the repo currently has a strong UI contract but no real runtime data contract.

# 7. Integration Readiness Assessment

## Integration Readiness

### Discord

#### Current readiness

Ready UI surfaces:

- Board hub already treats boards as Discord workspaces: `src/components/boards/boards-hub.tsx`, `src/components/boards/board-card.tsx`
- Board domain model already includes channels and source messages: `src/lib/types.ts`
- Task drawer already has an excellent message-ingestion target in `src/components/task/source-message-list.tsx`
- Board workflow assumes Discord-derived task detection from conversation

What looks intentionally prepared for Discord data:

- `Board.channels`
- `SourceMessage`
- `Task.sourceChannelIds`
- `Task.sourceMessages`
- workflow copy throughout `board-view`, `task-card`, and `task-detail-drawer`

Missing backend pieces:

- Discord auth/bot install flow
- guild/server selection persistence
- channel sync configuration
- message ingestion and normalization
- message-to-task analysis pipeline trigger
- sync jobs/webhooks/polling

Missing types/contracts:

- canonical Discord server/guild model
- canonical Discord channel model with external ids
- canonical Discord message model with author id, thread metadata, timestamps, and raw payload references
- sync run / ingestion run model

Recommended insertion points:

- Replace `src/lib/mock-data.ts` with repository-backed board reads
- Add a Discord integration layer under a new folder such as `src/lib/discord/*`
- Add API/server entrypoints for sync/analyze, likely under `src/app/api/*`
- Feed real messages first into the task drawer/source-message experience, because that surface is already strongest

#### Assessment

Discord is the most UI-ready integration in the repo. The product model is already built around it, but there is zero ingestion or persistence code yet.

### Civic

#### Current readiness

Ready UI surfaces:

- Waiting-for-approval stage in kanban: `src/components/task/task-card.tsx`
- Approval stage in drawer: `src/components/task/task-detail-drawer.tsx`
- workflow stepper explicitly models `Detected -> Approval -> Executed`
- context copy repeatedly emphasizes human approval before execution

What looks like an approval gate already:

- `Task.status === "waiting"`
- approval action section in `ApprovalStageContent`
- `Approve` / `Reject` buttons in task cards and drawer

Missing backend pieces:

- authentication/session layer
- identity and role mapping
- approval decision persistence
- audit trail of who approved/rejected and when
- gated execution logic after approval

Missing types/contracts:

- user identity model
- approval decision model
- approval state history model
- permission/role model

Recommended insertion points:

- Start in `src/components/task/task-card.tsx` and `src/components/task/task-detail-drawer.tsx`
- Add an approval repository/service first, then attach Civic-authenticated actors to it
- Add route protection or user/session hydration later, after task approval persistence exists

#### Assessment

The approval UI exists, but Civic-specific auth/approval implementation does not. The repo is approval-UX ready, not auth-system ready.

### Gemini AI

#### Current readiness

Ready UI surfaces:

- `Task.aiReasoning`
- `Task.whyItMatters`
- `Task.nextMoves`
- `Task.outputs`
- `Board.aiSummary`
- AI understanding panel on the Context page
- Analyze CTA on the board page

Best components to connect first:

- `src/components/boards/board-view.tsx`
  - Analyze button should trigger a real run
- `src/components/task/task-detail-drawer.tsx`
  - strongest output surface for reasoning, actions, and artifacts
- `src/components/context/context-form.tsx`
  - can support prompt/context generation and preview

Missing backend pieces:

- Gemini client/service
- prompt construction from workspace context + messages
- typed structured output parsing
- analysis run orchestration
- persistence of analysis results and artifacts

Missing types/contracts:

- analysis run model
- task candidate / AI proposal model
- artifact generation model
- prompt context model
- structured response schemas

Recommended insertion points:

- Introduce a typed Gemini service under `src/lib/gemini/*`
- Replace the analyze timeout in `src/components/boards/board-view.tsx`
- Make the board read path consume persisted/generated tasks instead of mock tasks

#### Assessment

Gemini has many ready output surfaces in the UI. It is the most obvious intelligence integration after persistence exists.

### Supabase

#### Current readiness

Ready UI surfaces likely meant to persist:

- boards/workspaces
- channels
- members/team roles
- project context
- tasks
- source messages
- timelines
- approvals
- generated outputs

Actual code signals:

- `@supabase/supabase-js` is installed in `package.json`
- no Supabase client or env usage exists in `src/*`

Missing backend pieces:

- Supabase client setup
- env variable pattern
- schema/tables
- migrations
- read/write repositories
- auth coupling strategy
- row-level security decisions

Missing types/contracts:

- DB row shapes or generated types
- mapper layer between DB rows and UI models
- shared ids for boards/channels/messages/tasks/users

Recommended insertion points:

- First replace `src/lib/mock-data.ts` with a repository layer that can later read Supabase
- Create `src/lib/supabase/client.ts` and `src/lib/supabase/server.ts`
- Introduce board/task/context repositories before wiring UI mutations

#### Assessment

Supabase is dependency-ready only. There is no actual DB wiring yet.

# 8. Current Placeholder / Mocked Areas

## Core seeded data

### `src/lib/mock-data.ts`

This file is the largest placeholder in the repo. It contains:

- all boards
- all tasks
- all channels
- all members
- all project context
- all source messages
- all timelines
- all suggested actions
- all outputs/artifacts

This is effectively the entire backend right now.

## Simulated analysis

### `src/components/boards/board-view.tsx`

- Analyze button runs `setTimeout`
- updates `analysisState`
- updates `lastAnalyzedAt`
- does not fetch, persist, or recompute tasks

### `src/components/boards/board-header.tsx`

- displays analysis state only
- no integration behind the CTA

## Fake task actions

### `src/components/task/task-card.tsx`

- `Approve` button has no approval mutation
- `Reject` button has no rejection mutation
- buttons mostly stop propagation

### `src/components/task/next-moves-panel.tsx`

- explicitly labels actions as `UI only`
- runs fake action progress with `setTimeout`
- no artifact generation or task mutation

## Fake save flows

### `src/components/context/context-form.tsx`

- Save uses timeout only
- no persistence
- AI understanding output is fixed template logic, not model output

### `src/components/people/people-form.tsx`

- Save uses timeout only
- no persistence

## Heuristic / hardcoded UI content

### `src/components/boards/board-card.tsx`

- board insight line is partly hardcoded by board id in `getAiActivityLine`
- not generated from actual analysis metadata

### `src/components/boards/board-card.tsx`

- `CreateBoardCard` is visually present but has no creation flow

## Unused or disconnected UI

### `src/components/boards/board-hero.tsx`

- not used anywhere in the active component tree
- contains surfaced actions for:
  - Add Context
  - Add People
  - Manage Channels
  - Fetch Messages
  - Analyze
- most of these actions are not currently wired

### `src/components/ui/stat-pill.tsx`

- no active usages found

### `src/app/boards/[boardId]/people/page.tsx`

- route exists
- no visible link from active shell/header to reach it

# 9. Risks / Technical Gaps

## 1. The current domain model is UI-first, not persistence-first

`src/lib/types.ts` models everything as a single nested `Board` object with embedded tasks, embedded source messages, embedded timeline events, and embedded context. This is convenient for a demo but not ideal for:

- normalized persistence
- incremental sync
- task updates
- approval history
- message ingestion
- multi-user concurrency

## 2. `src/lib/mock-data.ts` is a monolith

The app currently depends on one large file for both:

- seed content
- computed selectors

That will slow integration unless read/query responsibilities are extracted first.

## 3. No shared backend contract exists yet

There is no clean boundary between:

- UI view models
- persisted entities
- external integration payloads
- AI structured outputs

Without that boundary, Discord/Gemini/Supabase/Civic wiring will create avoidable type drift.

## 4. Approval is represented too simply for real-world use

Current approval is only implied by:

- `Task.status`
- timeline events
- button labels

Real approval will need:

- actor identity
- approval decision records
- timestamps
- rationale/comments
- policy/permission checks

## 5. Message ingestion and analysis runs are missing as first-class entities

The UI assumes message traceability, but there is no model for:

- sync run
- analysis run
- task candidate generation
- model version / prompt version
- re-analysis status

## 6. The route tree is small, but navigation is incomplete

- `/boards/[boardId]/people` exists but is not linked in active navigation
- `board-hero.tsx` exposes actions that the active board page does not

This is not a major blocker, but it does indicate that route/UI ownership still needs consolidation.

## 7. Several installed dependencies are unused

Installed but unused in `src/*`:

- `@supabase/supabase-js`
- `openai`
- `zod`
- `@radix-ui/react-scroll-area`
- `@radix-ui/react-tabs`

That is not harmful by itself, but it means package.json overstates current implementation maturity.

# 10. Recommended Next Integration Order

This order is specific to the current repo shape.

## Phase 1: Define canonical entities and split UI types from backend/domain types

Goal:

- stabilize the shared model before touching integrations

Files likely to change:

- `src/lib/types.ts`
- `src/lib/mock-data.ts`
- new files under something like `src/lib/types/*` or `src/lib/contracts/*`

Why first:

- the UI already assumes a domain; it now needs a backend-safe version of that domain
- every later integration depends on stable ids and schemas

## Phase 2: Introduce Supabase schema, clients, and repository layer

Goal:

- replace `mock-data.ts` as the source of truth

Files likely to change:

- new `src/lib/supabase/client.ts`
- new `src/lib/supabase/server.ts`
- new repository files such as `src/lib/repositories/boards.ts`, `tasks.ts`, `context.ts`
- route files under `src/app/boards/*`
- create `supabase/migrations/*` or equivalent

Why second:

- Discord, Gemini, and Civic all need a persistent base
- without persistence, every integration is temporary

## Phase 3: Wire Discord workspace/channel/message ingestion

Goal:

- populate boards, channels, and source messages from a real source

Files likely to change:

- new `src/lib/discord/*`
- new `src/app/api/discord/*`
- repositories introduced in Phase 2
- read surfaces in `src/app/boards/*`

Why third:

- the product is centered on Discord-originated signals
- real message data should exist before real AI analysis runs

## Phase 4: Add Gemini analysis pipeline and structured task generation

Goal:

- replace seeded AI reasoning, next moves, and outputs with generated data

Files likely to change:

- `src/components/boards/board-view.tsx`
- `src/components/task/task-detail-drawer.tsx`
- `src/components/context/context-form.tsx`
- new `src/lib/gemini/*`
- new API/server orchestration entrypoint

Why fourth:

- Gemini needs real messages and persistent storage to be useful
- the UI is already designed around AI outputs

## Phase 5: Add Civic-backed auth and approval flows

Goal:

- turn the approval stage into a real identity-backed workflow

Files likely to change:

- `src/components/task/task-card.tsx`
- `src/components/task/task-detail-drawer.tsx`
- `src/components/layout/app-shell.tsx`
- new `src/lib/civic/*`
- approval repositories/tables

Why fifth:

- approval only matters once there are real tasks and users
- Civic should layer onto existing persisted workflow entities

## Phase 6: Finalize mutation flows, status transitions, and auditability

Goal:

- make task lifecycle transitions durable and observable

Files likely to change:

- workflow/task components
- repositories
- timeline generation
- activity logging

Why last:

- by this point the repo will have real entities, identities, and analysis outputs

# 11. Concrete File-Level Action Plan

## Frontend

Already central:

- `src/components/boards/board-view.tsx`
- `src/components/boards/board-dashboard.tsx`
- `src/components/task/task-detail-drawer.tsx`
- `src/components/task/task-card.tsx`
- `src/components/context/context-form.tsx`
- `src/components/people/people-form.tsx`
- `src/components/layout/app-shell.tsx`

Likely to need modification next:

- `src/app/boards/page.tsx`
- `src/app/boards/[boardId]/page.tsx`
- `src/app/boards/[boardId]/context/page.tsx`
- `src/app/boards/[boardId]/people/page.tsx`
- `src/components/boards/board-header.tsx`

Should probably be created:

- loading/error states for board reads
- integration-aware action handlers for analyze/approve/reject/save

## Backend

Already central but temporary:

- `src/lib/mock-data.ts`

Likely to need modification next:

- `src/lib/mock-data.ts` should likely be reduced or retired after repository extraction

Should probably be created:

- `src/app/api/discord/*`
- `src/app/api/analyze/*`
- `src/app/api/approvals/*`
- `src/app/api/boards/*` if route handlers are preferred over direct server reads

## Shared types/contracts

Already central:

- `src/lib/types.ts`

Likely to need modification next:

- split UI view models from persisted entities
- add ids/contracts for workspace, channel, message, task, approval, analysis run, artifact

Should probably be created:

- `src/lib/contracts/discord.ts`
- `src/lib/contracts/tasks.ts`
- `src/lib/contracts/approvals.ts`
- `src/lib/contracts/analysis.ts`

## Integrations

Should probably be created:

- `src/lib/discord/client.ts`
- `src/lib/discord/mappers.ts`
- `src/lib/gemini/client.ts`
- `src/lib/gemini/prompts.ts`
- `src/lib/gemini/parsers.ts`
- `src/lib/civic/client.ts`
- `src/lib/civic/approvals.ts`

## Database

Should probably be created:

- `src/lib/supabase/client.ts`
- `src/lib/supabase/server.ts`
- `src/lib/repositories/boards.ts`
- `src/lib/repositories/tasks.ts`
- `src/lib/repositories/messages.ts`
- `src/lib/repositories/context.ts`
- `supabase/migrations/*` or equivalent database schema directory

# 12. Short Executive Summary

What is already strong:

- the product concept is clear
- the route tree is simple
- the board/task UI is cohesive and implementation-ready
- the task drawer is a strong target for real Discord + Gemini + approval data

What is still fake / not wired:

- all data
- all saves
- all approvals
- all analysis
- all integrations
- all persistence

What should be implemented first:

- define canonical entities and ids
- stand up Supabase-backed repositories
- replace `mock-data.ts` reads with real board/task/context queries
- then wire Discord ingestion and Gemini analysis into the existing UI surfaces
