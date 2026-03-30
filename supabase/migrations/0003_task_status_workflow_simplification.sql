alter table public.tasks
  drop constraint if exists tasks_status_check;

update public.tasks
set status = case
  when status in ('detected', 'waiting') then 'waiting_approval'
  when status = 'in_execution' then 'executed'
  else status
end
where status in ('detected', 'waiting', 'in_execution');

alter table public.tasks
  add constraint tasks_status_check
  check (status in ('waiting_approval', 'executed', 'dismissed'));

comment on constraint tasks_status_check on public.tasks is
  'Simplified MVP workflow: waiting_approval, executed, dismissed.';
