-- Roblox profile-description ownership verification for ROW.GG
create table if not exists public.roblox_verification_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  roblox_user_id text not null,
  roblox_username text not null,
  verification_code text not null unique,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists roblox_verification_challenges_user_created_idx
  on public.roblox_verification_challenges (user_id, created_at desc);

alter table public.roblox_verification_challenges enable row level security;
revoke all on public.roblox_verification_challenges from anon, authenticated;