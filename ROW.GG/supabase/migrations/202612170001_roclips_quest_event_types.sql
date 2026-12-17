-- Expand the ROCLIPS quest event types and enable the five agreed ROCLIPS quests.
create or replace function public.record_roclips_quest_event(
  p_user_id uuid, p_device_id uuid, p_event_id uuid, p_event_type text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  q record;
  v_period_start date;
  v_count integer;
  v_claim_id uuid;
  v_awarded bigint := 0;
  v_new_claims jsonb := '[]'::jsonb;
  v_inserted_id uuid;
  v_now timestamptz := now();
begin
  if p_event_type not in ('app_open', 'clip_saved', 'clip_15s', 'clip_exported') then
    raise exception 'Unsupported ROCLIPS event type';
  end if;
  update public.rowgg_roclips_devices set last_seen_at = v_now
    where id = p_device_id and user_id = p_user_id and revoked_at is null;
  if not found then raise exception 'Invalid or revoked ROCLIPS device'; end if;

  if p_event_type = 'app_open' and exists (
    select 1 from public.rowgg_quest_events
    where user_id = p_user_id and event_type = 'app_open'
      and created_at >= date_trunc('day', v_now at time zone 'utc') at time zone 'utc'
  ) then
    return jsonb_build_object('awarded_rc', 0, 'new_claims', '[]'::jsonb, 'rate_limited', true);
  end if;
  if p_event_type in ('clip_saved', 'clip_15s', 'clip_exported') and exists (
    select 1 from public.rowgg_quest_events
    where user_id = p_user_id and event_type = p_event_type
      and created_at > v_now - interval '10 seconds'
  ) then
    return jsonb_build_object('awarded_rc', 0, 'new_claims', '[]'::jsonb, 'rate_limited', true);
  end if;

  insert into public.rowgg_quest_events(user_id, device_id, event_id, event_type)
  values (p_user_id, p_device_id, p_event_id, p_event_type)
  on conflict (user_id, event_id) do nothing returning id into v_inserted_id;
  if v_inserted_id is null then
    return jsonb_build_object('awarded_rc', 0, 'new_claims', '[]'::jsonb, 'duplicate', true);
  end if;

  for q in select * from public.rowgg_quests where active = true and event_type = p_event_type loop
    v_period_start := case q.period
      when 'daily' then (v_now at time zone 'utc')::date
      when 'weekly' then date_trunc('week', v_now at time zone 'utc')::date
      else date '2000-01-01' end;
    if q.event_type = 'app_open' then
      select count(distinct (created_at at time zone 'utc')::date)::integer into v_count
      from public.rowgg_quest_events where user_id = p_user_id and event_type = q.event_type
        and created_at >= (v_period_start::timestamp at time zone 'utc');
    else
      select count(*)::integer into v_count from public.rowgg_quest_events
      where user_id = p_user_id and event_type = q.event_type
        and created_at >= (v_period_start::timestamp at time zone 'utc');
    end if;
    if v_count >= q.target_count then
      v_claim_id := null;
      insert into public.rowgg_quest_claims(user_id, quest_id, period_start, progress, reward_rc)
      values (p_user_id, q.id, v_period_start, v_count, q.reward_rc)
      on conflict (user_id, quest_id, period_start) do nothing returning id into v_claim_id;
      if v_claim_id is not null then
        insert into public.rowgg_wallets(user_id, balance) values (p_user_id, q.reward_rc)
        on conflict (user_id) do update
          set balance = public.rowgg_wallets.balance + excluded.balance, updated_at = v_now;
        insert into public.rowgg_wallet_transactions(user_id, claim_id, amount_rc, reason)
        values (p_user_id, v_claim_id, q.reward_rc, 'Quest: ' || q.title);
        v_awarded := v_awarded + q.reward_rc;
        v_new_claims := v_new_claims || jsonb_build_array(
          jsonb_build_object('quest_id', q.id, 'title', q.title, 'reward_rc', q.reward_rc));
      end if;
    end if;
  end loop;
  return jsonb_build_object('awarded_rc', v_awarded, 'new_claims', v_new_claims);
end;
$function$;

update public.rowgg_quests set active = false;
insert into public.rowgg_quests
  (id, title, description, category, event_type, target_count, reward_rc, period, active, sort_order)
values
  ('roclips-first-open', 'First Launch', 'Open ROCLIPS after connecting your installation.', 'ROCLIPS', 'app_open', 1, 1, 'lifetime', true, 1),
  ('roclips-15-second-clip', '15-Second Creator', 'Save a video clip that is at least 15 seconds long.', 'ROCLIPS', 'clip_15s', 1, 3, 'lifetime', true, 2),
  ('roclips-first-save', 'Save Your First Clip', 'Finish and save your first ROCLIPS video clip.', 'ROCLIPS', 'clip_saved', 1, 3, 'lifetime', true, 3),
  ('roclips-first-export', 'Export a Clip', 'Export one saved video clip from your ROCLIPS library.', 'ROCLIPS', 'clip_exported', 1, 5, 'lifetime', true, 4),
  ('roclips-three-days', 'Three-Day Streak', 'Open ROCLIPS on 3 different days.', 'ROCLIPS', 'app_open', 3, 10, 'lifetime', true, 5)
on conflict (id) do update set
  title = excluded.title, description = excluded.description, category = excluded.category,
  event_type = excluded.event_type, target_count = excluded.target_count,
  reward_rc = excluded.reward_rc, period = excluded.period,
  active = excluded.active, sort_order = excluded.sort_order;
