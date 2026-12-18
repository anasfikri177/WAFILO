-- Safe organization onboarding: creates the tenant and its first owner atomically.
create or replace function public.create_organization(
  org_name text,
  org_type text default 'other'
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_org_id uuid;
  clean_name text := nullif(trim(org_name), '');
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  if clean_name is null or char_length(clean_name) > 120 then
    raise exception 'Organization name must contain 1 to 120 characters';
  end if;
  insert into public.profiles(id) values ((select auth.uid())) on conflict (id) do nothing;
  insert into public.organizations(name,business_type)
    values (clean_name, coalesce(nullif(trim(org_type),''),'other'))
    returning id into new_org_id;
  insert into public.organization_members(organization_id,user_id,role)
    values (new_org_id,(select auth.uid()),'owner');
  return new_org_id;
end;
$$;
revoke all on function public.create_organization(text,text) from public;
grant execute on function public.create_organization(text,text) to authenticated;

-- Keep direct tenant creation closed; use the atomic RPC above.
drop policy if exists "owners create organizations" on public.organizations;
create policy "owners create organizations" on public.organizations for insert to authenticated with check (false);
