create table if not exists public.google_account_connections (
  id uuid primary key default gen_random_uuid(),
  civic_user_id text not null unique,
  google_subject text not null,
  google_email text not null,
  granted_scopes text[] not null default '{}',
  encrypted_access_token text not null,
  encrypted_refresh_token text,
  token_expiry timestamptz,
  token_type text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists google_account_connections_google_email_idx
  on public.google_account_connections (google_email);

drop trigger if exists google_account_connections_set_updated_at
  on public.google_account_connections;

create trigger google_account_connections_set_updated_at
before update on public.google_account_connections
for each row execute function public.set_updated_at();
