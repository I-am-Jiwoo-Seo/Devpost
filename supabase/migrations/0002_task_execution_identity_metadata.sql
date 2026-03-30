alter table public.tasks
  add column if not exists execution_type text not null default 'user_action',
  add column if not exists requires_verification boolean not null default false,
  add column if not exists verification_type text not null default 'none',
  add column if not exists suggested_output_type text not null default 'none';

comment on column public.tasks.execution_type is
  'Whether AlterMind can execute the task automatically or it requires a user action.';

comment on column public.tasks.requires_verification is
  'Whether the task requires identity verification before execution.';

comment on column public.tasks.verification_type is
  'Verification provider hint for execution-gated tasks. none when no verification is required.';

comment on column public.tasks.suggested_output_type is
  'Suggested first artifact/output type for executing the task.';
