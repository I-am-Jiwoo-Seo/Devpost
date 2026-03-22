create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  subtitle text not null default '',
  ai_summary text not null default '',
  server_icon text not null default '',
  category text not null check (category in ('hackathon', 'university', 'coursework', 'general')),
  external_discord_guild_id text unique,
  last_synced_at timestamptz,
  last_message_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.workspace_channels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  external_discord_channel_id text unique,
  name text not null,
  purpose text not null default '',
  linked_message_count integer not null default 0 check (linked_message_count >= 0),
  is_selected boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (workspace_id, name)
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  external_discord_user_id text,
  name text not null,
  role text not null default '',
  avatar_fallback text not null default '',
  focus text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (workspace_id, name)
);

create table if not exists public.workspace_context (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  project_overview text not null default '',
  sensitivity text not null default 'Balanced' check (sensitivity in ('Low', 'Balanced', 'High')),
  auto_group_related_discussion boolean not null default true,
  suggest_actions_automatically boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.context_goals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  due_date date,
  priority text not null check (priority in ('low', 'medium', 'high', 'critical')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.channel_roles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel_id uuid not null references public.workspace_channels(id) on delete cascade,
  purpose text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (workspace_id, channel_id)
);

create table if not exists public.discord_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel_id uuid not null references public.workspace_channels(id) on delete cascade,
  external_message_id text,
  external_author_id text,
  author_display_name text not null,
  content text not null,
  timestamp timestamptz not null,
  raw_payload jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (channel_id, external_message_id)
);

create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null check (provider in ('gemini', 'system')),
  model text not null,
  status text not null check (status in ('queued', 'running', 'completed', 'failed')),
  prompt_version text,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  analysis_run_id uuid references public.analysis_runs(id) on delete set null,
  title text not null,
  type text not null check (type in ('bug', 'task', 'deadline', 'decision', 'idea')),
  status text not null check (status in ('detected', 'waiting', 'in_execution')),
  priority text not null check (priority in ('low', 'medium', 'high', 'critical')),
  confidence numeric(5,4) not null default 0 check (confidence >= 0 and confidence <= 1),
  assignee_member_id uuid references public.workspace_members(id) on delete set null,
  due_date date,
  latest_update text not null default '',
  execution_status text,
  ai_reasoning text not null default '',
  why_it_matters text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_source_links (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  message_id uuid not null references public.discord_messages(id) on delete cascade,
  highlight_text text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  unique (task_id, message_id)
);

create table if not exists public.task_timeline_events (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  description text not null default '',
  actor_label text not null,
  timestamp timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.approval_decisions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id text not null,
  provider text not null check (provider in ('civic', 'manual')),
  status text not null check (status in ('approved', 'rejected')),
  rationale text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_artifacts (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  analysis_run_id uuid references public.analysis_runs(id) on delete set null,
  kind text not null check (kind in ('meeting_note', 'message_preview', 'checklist')),
  title text not null,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_workspace_channels_workspace_id
  on public.workspace_channels (workspace_id);

create index if not exists idx_workspace_members_workspace_id
  on public.workspace_members (workspace_id);

create index if not exists idx_context_goals_workspace_id
  on public.context_goals (workspace_id);

create index if not exists idx_channel_roles_workspace_id
  on public.channel_roles (workspace_id);

create index if not exists idx_discord_messages_workspace_channel_timestamp
  on public.discord_messages (workspace_id, channel_id, timestamp desc);

create index if not exists idx_analysis_runs_workspace_id
  on public.analysis_runs (workspace_id, created_at desc);

create index if not exists idx_tasks_workspace_status
  on public.tasks (workspace_id, status, updated_at desc);

create index if not exists idx_task_source_links_task_id
  on public.task_source_links (task_id);

create index if not exists idx_task_timeline_events_task_id
  on public.task_timeline_events (task_id, timestamp asc);

create index if not exists idx_approval_decisions_task_id
  on public.approval_decisions (task_id, created_at asc);

create index if not exists idx_task_artifacts_task_id
  on public.task_artifacts (task_id, created_at desc);

drop trigger if exists set_workspaces_updated_at on public.workspaces;
create trigger set_workspaces_updated_at
before update on public.workspaces
for each row
execute function public.set_updated_at();

drop trigger if exists set_workspace_channels_updated_at on public.workspace_channels;
create trigger set_workspace_channels_updated_at
before update on public.workspace_channels
for each row
execute function public.set_updated_at();

drop trigger if exists set_workspace_members_updated_at on public.workspace_members;
create trigger set_workspace_members_updated_at
before update on public.workspace_members
for each row
execute function public.set_updated_at();

drop trigger if exists set_workspace_context_updated_at on public.workspace_context;
create trigger set_workspace_context_updated_at
before update on public.workspace_context
for each row
execute function public.set_updated_at();

drop trigger if exists set_context_goals_updated_at on public.context_goals;
create trigger set_context_goals_updated_at
before update on public.context_goals
for each row
execute function public.set_updated_at();

drop trigger if exists set_channel_roles_updated_at on public.channel_roles;
create trigger set_channel_roles_updated_at
before update on public.channel_roles
for each row
execute function public.set_updated_at();

drop trigger if exists set_discord_messages_updated_at on public.discord_messages;
create trigger set_discord_messages_updated_at
before update on public.discord_messages
for each row
execute function public.set_updated_at();

drop trigger if exists set_analysis_runs_updated_at on public.analysis_runs;
create trigger set_analysis_runs_updated_at
before update on public.analysis_runs
for each row
execute function public.set_updated_at();

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

drop trigger if exists set_task_artifacts_updated_at on public.task_artifacts;
create trigger set_task_artifacts_updated_at
before update on public.task_artifacts
for each row
execute function public.set_updated_at();

-- TODO: Milestone 2 should add seed/dev data aligned with the current prototype boards.
-- TODO: Milestone 3 should add RLS policies once auth and approval actors are wired in.
