-- Move SECURITY DEFINER helpers out of the exposed API schema and remove overlapping RLS policies.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_org_member(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.organization_members m
       where m.organization_id = target_org
         and m.user_id = (select auth.uid())
     );
$$;

create or replace function private.has_org_role(target_org uuid, allowed public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.organization_members m
       where m.organization_id = target_org
         and m.user_id = (select auth.uid())
         and m.role = any(allowed)
     );
$$;

create or replace function private.create_organization_impl(org_name text, org_type text default 'other')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_org_id uuid;
  clean_name text := nullif(trim(org_name), '');
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  if clean_name is null or char_length(clean_name) > 120 then
    raise exception 'Organization name must contain 1 to 120 characters';
  end if;
  insert into public.profiles(id) values (current_user_id) on conflict (id) do nothing;
  insert into public.organizations(name, business_type)
    values (clean_name, coalesce(nullif(trim(org_type), ''), 'other'))
    returning id into new_org_id;
  insert into public.organization_members(organization_id, user_id, role)
    values (new_org_id, current_user_id, 'owner');
  return new_org_id;
end;
$$;

revoke all on function private.is_org_member(uuid) from public, anon;
revoke all on function private.has_org_role(uuid, public.member_role[]) from public, anon;
revoke all on function private.create_organization_impl(text, text) from public, anon;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, public.member_role[]) to authenticated;
grant execute on function private.create_organization_impl(text, text) to authenticated;

create or replace function public.create_organization(org_name text, org_type text default 'other')
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_organization_impl(org_name, org_type);
$$;
revoke all on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;

drop policy if exists "members read organizations" on public.organizations;
create policy "members read organizations" on public.organizations for select to authenticated using (private.is_org_member(id));
drop policy if exists "owners update organizations" on public.organizations;
create policy "owners update organizations" on public.organizations for update to authenticated
  using (private.has_org_role(id, array['owner']::public.member_role[]))
  with check (private.has_org_role(id, array['owner']::public.member_role[]));

drop policy if exists "members read memberships" on public.organization_members;
drop policy if exists "owners manage memberships" on public.organization_members;
create policy "members read memberships" on public.organization_members for select to authenticated using (private.is_org_member(organization_id));
create policy "owners insert memberships" on public.organization_members for insert to authenticated with check (private.has_org_role(organization_id, array['owner']::public.member_role[]));
create policy "owners update memberships" on public.organization_members for update to authenticated
  using (private.has_org_role(organization_id, array['owner']::public.member_role[]))
  with check (private.has_org_role(organization_id, array['owner']::public.member_role[]));
create policy "owners delete memberships" on public.organization_members for delete to authenticated using (private.has_org_role(organization_id, array['owner']::public.member_role[]));

drop policy if exists "members read programs" on public.loyalty_programs;
drop policy if exists "managers manage programs" on public.loyalty_programs;
create policy "members read programs" on public.loyalty_programs for select to authenticated using (private.is_org_member(organization_id));
create policy "managers insert programs" on public.loyalty_programs for insert to authenticated with check (private.has_org_role(organization_id, array['owner','manager']::public.member_role[]));
create policy "managers update programs" on public.loyalty_programs for update to authenticated
  using (private.has_org_role(organization_id, array['owner','manager']::public.member_role[]))
  with check (private.has_org_role(organization_id, array['owner','manager']::public.member_role[]));
create policy "managers delete programs" on public.loyalty_programs for delete to authenticated using (private.has_org_role(organization_id, array['owner','manager']::public.member_role[]));

drop policy if exists "members read customers" on public.customers;
drop policy if exists "staff manage customers" on public.customers;
create policy "members read customers" on public.customers for select to authenticated using (private.is_org_member(organization_id));
create policy "staff insert customers" on public.customers for insert to authenticated with check (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));
create policy "staff update customers" on public.customers for update to authenticated
  using (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]))
  with check (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));
create policy "staff delete customers" on public.customers for delete to authenticated using (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));

drop policy if exists "members read cards" on public.loyalty_cards;
drop policy if exists "staff manage cards" on public.loyalty_cards;
create policy "members read cards" on public.loyalty_cards for select to authenticated using (private.is_org_member(organization_id));
create policy "staff insert cards" on public.loyalty_cards for insert to authenticated with check (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));
create policy "staff update cards" on public.loyalty_cards for update to authenticated
  using (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]))
  with check (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));
create policy "staff delete cards" on public.loyalty_cards for delete to authenticated using (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));

drop policy if exists "members read stamps" on public.stamp_events;
drop policy if exists "staff add stamps" on public.stamp_events;
create policy "members read stamps" on public.stamp_events for select to authenticated using (private.is_org_member(organization_id));
create policy "staff add stamps" on public.stamp_events for insert to authenticated with check (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));

drop policy if exists "members read redemptions" on public.reward_redemptions;
drop policy if exists "staff create redemptions" on public.reward_redemptions;
create policy "members read redemptions" on public.reward_redemptions for select to authenticated using (private.is_org_member(organization_id));
create policy "staff create redemptions" on public.reward_redemptions for insert to authenticated with check (private.has_org_role(organization_id, array['owner','manager','staff']::public.member_role[]));

drop function if exists public.is_org_member(uuid);
drop function if exists public.has_org_role(uuid, public.member_role[]);
