# Integration Baseline

## Current entities detected in the UI

The current UI and `src/lib/types.ts` already assume these entities:

- `Board`
- `Channel`
- `TeamMember`
- `Task`
- `SourceMessage`
- `TimelineEvent`
- `SuggestedAction`
- `Artifact`
- `BoardContext`
- `ContextGoal`
- `ChannelRole`

These are useful UI-facing shapes, but they are currently nested too tightly for real persistence and integration.

## Proposed canonical entities for implementation

Use the current UI shapes as view models, but introduce canonical backend/domain entities underneath them.

### Core workspace model

- `Workspace`
  - internal id
  - external Discord guild id
  - name
  - slug
  - category
  - lastSyncedAt
  - lastMessageAt
- `WorkspaceMember`
  - internal id
  - workspace id
  - external Discord user id if available
  - display name
  - role
  - focus
- `WorkspaceChannel`
  - internal id
  - workspace id
  - external Discord channel id
  - name
  - purpose
  - isSelected
  - linkedMessageCount

### Message + analysis model

- `DiscordMessage`
  - internal id
  - workspace id
  - channel id
  - external Discord message id
  - author id
  - content
  - createdAt
  - raw payload json
- `AnalysisRun`
  - internal id
  - workspace id
  - status
  - trigger source
  - model provider
  - model name
  - startedAt
  - completedAt
- `TaskCandidate`
  - internal id
  - analysis run id
  - proposed status
  - type
  - priority
  - confidence
  - ai reasoning
  - why it matters
- `TaskSourceLink`
  - task id
  - discord message id
  - highlight spans or highlight text

### Workflow + approval model

- `Task`
  - internal id
  - workspace id
  - title
  - type
  - status
  - priority
  - assignee member id
  - due date
  - latest update
- `TaskTimelineEvent`
  - internal id
  - task id
  - event type
  - actor id or system actor
  - description
  - createdAt
- `ApprovalDecision`
  - internal id
  - task id
  - actor id
  - provider
  - decision
  - rationale
  - createdAt
- `TaskArtifact`
  - internal id
  - task id
  - kind
  - title
  - content
  - createdByRunId

### Context model

- `WorkspaceContext`
  - workspace id
  - project overview
  - sensitivity
  - auto group related discussion
  - suggest actions automatically
- `ContextGoal`
  - internal id
  - workspace id
  - title
  - due date
  - priority
- `ChannelRole`
  - internal id
  - workspace id
  - channel id
  - purpose

## Suggested shared TypeScript interfaces

These are the first interfaces worth formalizing before integration:

```ts
export interface Workspace {
  id: string;
  discordGuildId: string | null;
  name: string;
  slug: string;
  category: string;
  lastSyncedAt: string | null;
  lastMessageAt: string | null;
}

export interface WorkspaceChannel {
  id: string;
  workspaceId: string;
  discordChannelId: string | null;
  name: string;
  purpose: string;
  isSelected: boolean;
  linkedMessageCount: number;
}

export interface DiscordMessage {
  id: string;
  workspaceId: string;
  channelId: string;
  discordMessageId: string;
  authorDisplayName: string;
  content: string;
  createdAt: string;
}

export interface TaskRecord {
  id: string;
  workspaceId: string;
  title: string;
  type: "bug" | "task" | "deadline" | "decision" | "idea";
  status: "detected" | "waiting" | "in_execution";
  priority: "low" | "medium" | "high" | "critical";
  confidence: number;
  assigneeMemberId?: string;
  dueDate?: string;
  latestUpdate: string;
  aiReasoning: string;
  whyItMatters: string;
}

export interface ApprovalDecision {
  id: string;
  taskId: string;
  actorId: string;
  provider: "civic";
  decision: "approved" | "rejected";
  rationale?: string;
  createdAt: string;
}

export interface AnalysisRun {
  id: string;
  workspaceId: string;
  provider: "gemini";
  model: string;
  status: "queued" | "running" | "completed" | "failed";
  startedAt?: string;
  completedAt?: string;
}
```

## UI Entity -> Backend Source

| UI Entity / Surface | Current Source | Recommended Backend Source |
| --- | --- | --- |
| Board hub card | `src/lib/mock-data.ts` board object | `workspaces` + task summary view in Supabase |
| Board channels | nested `Board.channels` | `workspace_channels` table fed from Discord sync |
| Board members | nested `Board.members` / `board.context.teamRoles` | `workspace_members` table, optionally enriched from Discord + manual edits |
| Task columns | nested `Board.tasks` | `tasks` table queried by workspace and status |
| Source messages in drawer | nested `Task.sourceMessages` | `discord_messages` joined through `task_source_links` |
| Timeline in drawer | nested `Task.timeline` | `task_timeline_events` |
| Suggested next moves | nested `Task.nextMoves` | Gemini-generated actions stored against `analysis_runs` or `task_artifacts` |
| Execution outputs | nested `Task.outputs` | `task_artifacts` |
| Context page | nested `Board.context` | `workspace_context`, `context_goals`, `channel_roles` |

## Discord message -> where it should land

- Raw Discord sync should land in a persisted `discord_messages` table.
- Channel membership/selection should land in `workspace_channels`.
- Message-to-task grounding should land in a join table like `task_source_links`.
- The best UI insertion point for the first real Discord data is `src/components/task/source-message-list.tsx`.

## AI insight/proposal -> where Gemini should feed

Gemini should first populate:

- `Task.aiReasoning`
- `Task.whyItMatters`
- `Task.nextMoves`
- `Task.outputs`
- board-level analysis metadata used by `src/components/boards/board-view.tsx`

Recommended landing model:

- `analysis_runs`
- `task_candidates`
- `task_artifacts`
- `task_source_links`

## Approval state -> where Civic should participate

The current approval UX already exists in:

- `src/components/task/task-card.tsx`
- `src/components/task/task-detail-drawer.tsx`

Civic should participate at:

- user identity/session
- approval action signing/verification if required by the Civic design
- persisted `approval_decisions`

Approval should not just toggle `Task.status`; it should produce durable approval records and timeline events.

## Persisted workspace/project/server/task objects -> where Supabase should store them

Recommended persistence split:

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

## Recommended mapping between UI sections and integration sources

| UI Section | First Integration Source |
| --- | --- |
| Board hub (`/boards`) | Supabase workspace summaries |
| Board workflow (`/boards/[boardId]`) | Supabase tasks grouped by status |
| Analyze button | Gemini analysis run endpoint + persisted run state |
| Source Messages | Discord-ingested messages from Supabase |
| Approval buttons | Civic-authenticated approval mutation + Supabase persistence |
| Context form | Supabase `workspace_context` write/read |
| People form | Supabase `workspace_members` write/read |

## Best first implementation step

Create a shared domain contract layer before wiring any provider:

1. split the current nested UI types from canonical persisted entities,
2. create Supabase schema for workspaces/channels/messages/tasks/context/approvals,
3. replace `src/lib/mock-data.ts` reads with repository functions returning the same UI shape the components already expect.

That preserves the current UI while giving Discord, Gemini, and Civic a stable backend target.
