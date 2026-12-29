create table if not exists public.row_ai_settings (
  id boolean primary key default true check (id = true),
  enabled boolean not null default false,
  provider text not null default 'gemini' check (provider in ('openai','gemini','deepseek')),
  model text not null default 'gemini-2.5-flash',
  daily_message_limit integer not null default 25 check (daily_message_limit between 1 and 100),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.row_ai_settings (id) values (true)
on conflict (id) do nothing;

create table if not exists public.row_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists row_ai_conversations_user_updated_idx
  on public.row_ai_conversations (user_id, updated_at desc);

create table if not exists public.row_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.row_ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 6000),
  provider text,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists row_ai_messages_conversation_created_idx
  on public.row_ai_messages (conversation_id, created_at asc);

create table if not exists public.row_ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  model text not null,
  succeeded boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists row_ai_usage_user_created_idx
  on public.row_ai_usage (user_id, created_at desc);

alter table public.row_ai_settings enable row level security;
alter table public.row_ai_conversations enable row level security;
alter table public.row_ai_messages enable row level security;
alter table public.row_ai_usage enable row level security;

revoke all on public.row_ai_settings from anon, authenticated;
revoke all on public.row_ai_conversations from anon, authenticated;
revoke all on public.row_ai_messages from anon, authenticated;
revoke all on public.row_ai_usage from anon, authenticated;

grant all on public.row_ai_settings to service_role;
grant all on public.row_ai_conversations to service_role;
grant all on public.row_ai_messages to service_role;
grant all on public.row_ai_usage to service_role;

create or replace function public.row_ai_touch_conversation()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  update public.row_ai_conversations
  set updated_at = now()
  where id = new.conversation_id and user_id = new.user_id;
  return new;
end;
$;

revoke all on function public.row_ai_touch_conversation() from public, anon, authenticated;
grant execute on function public.row_ai_touch_conversation() to service_role;

drop trigger if exists row_ai_messages_touch_conversation on public.row_ai_messages;
create trigger row_ai_messages_touch_conversation
after insert on public.row_ai_messages
for each row execute function public.row_ai_touch_conversation();
