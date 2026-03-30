create table if not exists public.civic_discord_identity_links (
  id uuid primary key default gen_random_uuid(),
  civic_user_id text not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  external_discord_guild_id text not null,
  external_discord_user_id text not null,
  discord_username text not null default '',
  discord_display_name text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (civic_user_id, workspace_id)
);

create index if not exists civic_discord_identity_links_workspace_idx
  on public.civic_discord_identity_links (workspace_id);

create index if not exists civic_discord_identity_links_discord_user_idx
  on public.civic_discord_identity_links (external_discord_user_id);

drop trigger if exists civic_discord_identity_links_set_updated_at
  on public.civic_discord_identity_links;

create trigger civic_discord_identity_links_set_updated_at
before update on public.civic_discord_identity_links
for each row execute function public.set_updated_at();
