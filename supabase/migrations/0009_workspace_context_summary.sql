alter table public.workspace_context
  add column if not exists context_summary text,
  add column if not exists context_summary_updated_at timestamptz;
