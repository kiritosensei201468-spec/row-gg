-- Optional Discord account linking for ROW.GG.
alter table public.profiles
  add column if not exists discord_user_id text,
  add column if not exists discord_username text,
  add column if not exists discord_avatar_url text;

create unique index if not exists profiles_discord_user_id_unique
  on public.profiles (discord_user_id)
  where discord_user_id is not null;

create table if not exists public.discord_oauth_states (
  id uuid primary key default gen_random_uuid(),
  state text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.discord_oauth_states enable row level security;
revoke all on public.discord_oauth_states from anon, authenticated;
grant all on public.discord_oauth_states to service_role;
