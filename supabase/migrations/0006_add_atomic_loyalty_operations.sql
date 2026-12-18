-- Atomic loyalty operations: keep card counters and audit events in sync.
create or replace function public.record_loyalty_stamp(target_card uuid, event_note text default null)
returns integer language plpgsql security invoker set search_path = ''
as $$
declare target_org uuid; new_count integer;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  update public.loyalty_cards set stamp_count = stamp_count + 1
   where id = target_card
   returning organization_id, stamp_count into target_org, new_count;
  if target_org is null then raise exception 'Card not found or access denied'; end if;
  insert into public.stamp_events(organization_id, card_id, created_by, note)
  values (target_org, target_card, (select auth.uid()), nullif(trim(event_note), ''));
  return new_count;
end;
$$;

create or replace function public.redeem_loyalty_reward(target_card uuid)
returns text language plpgsql security invoker set search_path = ''
as $$
declare target_org uuid; current_count integer; required_count integer; reward_text text;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  select c.organization_id, c.stamp_count, p.stamps_required, p.reward_description
    into target_org, current_count, required_count, reward_text
    from public.loyalty_cards c
    join public.loyalty_programs p on p.id = c.program_id and p.organization_id = c.organization_id
   where c.id = target_card for update of c;
  if target_org is null then raise exception 'Card not found or access denied'; end if;
  if current_count < required_count then raise exception 'Not enough stamps to redeem reward'; end if;
  update public.loyalty_cards set stamp_count = 0 where id = target_card;
  insert into public.reward_redemptions(organization_id, card_id, reward_description, redeemed_by)
  values (target_org, target_card, reward_text, (select auth.uid()));
  return reward_text;
end;
$$;

revoke all on function public.record_loyalty_stamp(uuid, text) from public, anon;
revoke all on function public.redeem_loyalty_reward(uuid) from public, anon;
grant execute on function public.record_loyalty_stamp(uuid, text) to authenticated;
grant execute on function public.redeem_loyalty_reward(uuid) to authenticated;
