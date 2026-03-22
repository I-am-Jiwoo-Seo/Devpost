alter table public.tasks
  add column if not exists relevant_to_user boolean,
  add column if not exists relevance_reason text,
  add column if not exists owner_name text,
  add column if not exists owner_type text,
  add column if not exists requires_user_action boolean;

update public.tasks
set
  relevant_to_user = coalesce(relevant_to_user, false),
  relevance_reason = coalesce(relevance_reason, ''),
  owner_type = coalesce(owner_type, 'unknown'),
  requires_user_action = coalesce(requires_user_action, false)
where
  relevant_to_user is null
  or relevance_reason is null
  or owner_type is null
  or requires_user_action is null;

alter table public.tasks
  alter column relevant_to_user set default false,
  alter column relevant_to_user set not null,
  alter column relevance_reason set default '',
  alter column relevance_reason set not null,
  alter column owner_type set default 'unknown',
  alter column owner_type set not null,
  alter column requires_user_action set default false,
  alter column requires_user_action set not null;

alter table public.tasks
  drop constraint if exists tasks_owner_type_check;

alter table public.tasks
  add constraint tasks_owner_type_check
  check (owner_type in ('current_user', 'other_person', 'shared', 'unknown'));
