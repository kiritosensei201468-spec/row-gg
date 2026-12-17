-- Weekly, website, account-connection, ROCLIPS and milestone quests.
alter table public.rowgg_quest_events
  add column if not exists metadata jsonb not null default '{}'::jsonb;

drop function if exists public.record_roclips_quest_event(uuid, uuid, uuid, text);

create or replace function public.record_roclips_quest_event(
  p_user_id uuid,
  p_device_id uuid,
  p_event_id uuid,
  p_event_type text,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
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
  v_page text := left(coalesce(p_metadata->>'page',''),120);
begin
  if p_event_type not in (
    'app_open','clip_saved','clip_15s','clip_exported',
    'website_visit','page_visit','first_review','review_submitted',
    'discord_connected','roblox_connected','creator_journey'
  ) and p_event_type not like 'milestone_%' then
    raise exception 'Unsupported quest event type';
  end if;

  if p_device_id is not null then
    if p_event_type not in ('app_open','clip_saved','clip_15s','clip_exported') then
      raise exception 'Invalid ROCLIPS event type';
    end if;
    update public.rowgg_roclips_devices
      set last_seen_at=v_now
      where id=p_device_id and user_id=p_user_id and revoked_at is null;
    if not found then raise exception 'Invalid or revoked ROCLIPS device'; end if;
  elsif p_event_type in ('app_open','clip_saved','clip_15s','clip_exported') then
    raise exception 'A linked ROCLIPS device is required';
  end if;

  if p_event_type='website_visit' and exists (
    select 1 from public.rowgg_quest_events
    where user_id=p_user_id and event_type=p_event_type
      and created_at >= date_trunc('day',v_now at time zone 'utc') at time zone 'utc'
  ) then
    return jsonb_build_object('awarded_rc',0,'new_claims','[]'::jsonb,'rate_limited',true);
  end if;

  if p_event_type='page_visit' and (
    v_page='' or exists (
      select 1 from public.rowgg_quest_events
      where user_id=p_user_id and event_type=p_event_type
        and metadata->>'page'=v_page
        and created_at >= date_trunc('day',v_now at time zone 'utc') at time zone 'utc'
    )
  ) then
    return jsonb_build_object('awarded_rc',0,'new_claims','[]'::jsonb,'rate_limited',true);
  end if;

  if p_event_type in ('clip_saved','clip_15s','clip_exported') and exists (
    select 1 from public.rowgg_quest_events
    where user_id=p_user_id and event_type=p_event_type
      and created_at > v_now-interval '10 seconds'
  ) then
    return jsonb_build_object('awarded_rc',0,'new_claims','[]'::jsonb,'rate_limited',true);
  end if;

  if p_event_type='review_submitted' and exists (
    select 1 from public.rowgg_quest_events
    where user_id=p_user_id and event_type=p_event_type
      and created_at >= date_trunc('day',v_now at time zone 'utc') at time zone 'utc'
  ) then
    return jsonb_build_object('awarded_rc',0,'new_claims','[]'::jsonb,'rate_limited',true);
  end if;

  insert into public.rowgg_quest_events(user_id,device_id,event_id,event_type,metadata)
  values(p_user_id,p_device_id,p_event_id,p_event_type,coalesce(p_metadata,'{}'::jsonb))
  on conflict(user_id,event_id) do nothing
  returning id into v_inserted_id;

  if v_inserted_id is null then
    return jsonb_build_object('awarded_rc',0,'new_claims','[]'::jsonb,'duplicate',true);
  end if;

  for q in
    select * from public.rowgg_quests
    where active=true and event_type=p_event_type
    order by sort_order,id
  loop
    v_period_start := case q.period
      when 'daily' then (v_now at time zone 'utc')::date
      when 'weekly' then date_trunc('week',v_now at time zone 'utc')::date
      else date '2000-01-01'
    end;

    if q.event_type in ('app_open','website_visit') then
      select count(distinct (created_at at time zone 'utc')::date)::integer into v_count
      from public.rowgg_quest_events
      where user_id=p_user_id and event_type=q.event_type
        and created_at >= (v_period_start::timestamp at time zone 'utc');
    elsif q.event_type='page_visit' then
      select count(distinct metadata->>'page')::integer into v_count
      from public.rowgg_quest_events
      where user_id=p_user_id and event_type=q.event_type
        and created_at >= (v_period_start::timestamp at time zone 'utc');
    else
      select count(*)::integer into v_count
      from public.rowgg_quest_events
      where user_id=p_user_id and event_type=q.event_type
        and created_at >= (v_period_start::timestamp at time zone 'utc');
    end if;

    if v_count >= q.target_count then
      v_claim_id := null;
      insert into public.rowgg_quest_claims(user_id,quest_id,period_start,progress,reward_rc)
      values(p_user_id,q.id,v_period_start,v_count,q.reward_rc)
      on conflict(user_id,quest_id,period_start) do nothing
      returning id into v_claim_id;

      if v_claim_id is not null then
        insert into public.rowgg_wallets(user_id,balance)
        values(p_user_id,q.reward_rc)
        on conflict(user_id) do update
          set balance=public.rowgg_wallets.balance+excluded.balance,updated_at=v_now;
        insert into public.rowgg_wallet_transactions(user_id,claim_id,amount_rc,reason)
        values(p_user_id,v_claim_id,q.reward_rc,'Quest: '||q.title);
        v_awarded := v_awarded+q.reward_rc;
        v_new_claims := v_new_claims||jsonb_build_array(
          jsonb_build_object('quest_id',q.id,'title',q.title,'reward_rc',q.reward_rc)
        );
      end if;
    end if;
  end loop;

  for q in
    select * from public.rowgg_quests
    where active=true and event_type like 'milestone_%'
    order by sort_order,id
  loop
    if q.event_type='milestone_rc_50' then
      select coalesce(sum(amount_rc),0)::integer into v_count
      from public.rowgg_wallet_transactions where user_id=p_user_id;
    else
      select count(*)::integer into v_count
      from public.rowgg_quest_claims
      where user_id=p_user_id and status='approved'
        and quest_id not like 'milestone-%';
    end if;

    if v_count >= q.target_count then
      v_claim_id := null;
      insert into public.rowgg_quest_claims(user_id,quest_id,period_start,progress,reward_rc)
      values(p_user_id,q.id,date '2000-01-01',v_count,q.reward_rc)
      on conflict(user_id,quest_id,period_start) do nothing
      returning id into v_claim_id;

      if v_claim_id is not null then
        insert into public.rowgg_wallets(user_id,balance)
        values(p_user_id,q.reward_rc)
        on conflict(user_id) do update
          set balance=public.rowgg_wallets.balance+excluded.balance,updated_at=v_now;
        insert into public.rowgg_wallet_transactions(user_id,claim_id,amount_rc,reason)
        values(p_user_id,v_claim_id,q.reward_rc,'Quest: '||q.title);
        v_awarded := v_awarded+q.reward_rc;
        v_new_claims := v_new_claims||jsonb_build_array(
          jsonb_build_object('quest_id',q.id,'title',q.title,'reward_rc',q.reward_rc)
        );
      end if;
    end if;
  end loop;

  return jsonb_build_object('awarded_rc',v_awarded,'new_claims',v_new_claims);
end;
$function$;

revoke all on function public.record_roclips_quest_event(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.record_roclips_quest_event(uuid,uuid,uuid,text,jsonb) to service_role;

insert into public.rowgg_quests
  (id,title,description,category,event_type,target_count,reward_rc,period,active,sort_order)
values
  ('web-daily-visitor','Daily Visitor','Visit ROW.GG today.','DAILY','website_visit',1,1,'daily',true,10),
  ('web-daily-explorer','Daily Explorer','Visit 3 different ROW.GG pages today.','DAILY','page_visit',3,2,'daily',true,11),
  ('web-daily-reviewer','Daily Reviewer','Submit a new product review today.','DAILY','review_submitted',1,2,'daily',true,12),
  ('web-weekly-explorer','Weekly Explorer','Visit ROW.GG on 5 different days this week.','WEEKLY','website_visit',5,5,'weekly',true,20),
  ('web-weekly-active-creator','Active Creator','Save 5 clips in ROCLIPS this week.','WEEKLY','clip_saved',5,5,'weekly',true,21),
  ('web-weekly-export-master','Export Master','Export 5 clips in ROCLIPS this week.','WEEKLY','clip_exported',5,7,'weekly',true,22),
  ('web-weekly-consistent-creator','Consistent Creator','Open ROCLIPS on 3 different days this week.','WEEKLY','app_open',3,5,'weekly',true,23),
  ('web-first-review','First Review','Submit your first product review.','WEBSITE','first_review',1,3,'lifetime',true,30),
  ('web-connect-discord','Discord Connected','Connect your Discord account to ROW.GG.','ACCOUNT','discord_connected',1,3,'lifetime',true,31),
  ('web-connect-roblox','Roblox Connected','Connect your Roblox account to ROW.GG.','ACCOUNT','roblox_connected',1,3,'lifetime',true,32),
  ('roclips-weekly-clip-collector','Clip Collector','Save 5 clips this week.','ROCLIPS','clip_saved',5,5,'weekly',true,40),
  ('roclips-weekly-export-beginner','Export Beginner','Export 3 clips this week.','ROCLIPS','clip_exported',3,4,'weekly',true,41),
  ('roclips-weekly-creator-journey','Creator Journey','Save and export a clip this week.','ROCLIPS','creator_journey',1,4,'weekly',true,42),
  ('roclips-weekly-seven-day','Seven-Day Creator','Open ROCLIPS on 7 different days this week.','ROCLIPS','app_open',7,12,'weekly',true,43),
  ('milestone-getting-started','Getting Started','Complete 5 quests.','MILESTONES','milestone_claims_5',5,3,'lifetime',true,80),
  ('milestone-quest-hunter','Quest Hunter','Complete 15 quests.','MILESTONES','milestone_claims_15',15,8,'lifetime',true,81),
  ('milestone-rc-collector','RC Collector','Earn 50 RC from quests.','MILESTONES','milestone_rc_50',50,5,'lifetime',true,82),
  ('milestone-dedicated-member','Dedicated Member','Complete 30 quests.','MILESTONES','milestone_claims_30',30,15,'lifetime',true,83)
on conflict (id) do update set
  title=excluded.title,description=excluded.description,category=excluded.category,
  event_type=excluded.event_type,target_count=excluded.target_count,
  reward_rc=excluded.reward_rc,period=excluded.period,active=excluded.active,
  sort_order=excluded.sort_order;

update public.rowgg_quests set active=true where id in (
  'roclips-first-open','roclips-15-second-clip','roclips-first-save',
  'roclips-first-export','roclips-three-days'
);
