alter table public.row_ai_settings
  alter column daily_message_limit set default 0;

alter table public.row_ai_settings
  drop constraint if exists row_ai_settings_daily_message_limit_check;

alter table public.row_ai_settings
  add constraint row_ai_settings_daily_message_limit_check
  check (daily_message_limit between 0 and 100);

update public.row_ai_settings
set daily_message_limit = 0
where id = true;
