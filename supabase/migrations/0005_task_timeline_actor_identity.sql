alter table public.task_timeline_events
add column if not exists actor_id text null;

create index if not exists task_timeline_events_actor_id_idx
  on public.task_timeline_events (actor_id);
