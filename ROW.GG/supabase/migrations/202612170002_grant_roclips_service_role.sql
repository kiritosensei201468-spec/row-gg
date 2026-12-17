-- Allow the ROCLIPS Edge Function's service_role client to access quest data.
-- These grants are server-side only; anon and authenticated roles remain ungranted.
grant usage on schema public to service_role;

grant select, insert, update, delete
on table
  public.rowgg_quests,
  public.rowgg_quest_events,
  public.rowgg_quest_claims,
  public.rowgg_roclips_devices,
  public.rowgg_roclips_pairing_codes,
  public.rowgg_wallets,
  public.rowgg_wallet_transactions
to service_role;

grant execute on function public.record_roclips_quest_event(uuid, uuid, uuid, text)
to service_role;
