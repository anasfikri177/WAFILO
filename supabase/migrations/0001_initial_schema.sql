-- WAFILO initial multi-tenant schema (Supabase / PostgreSQL)
create extension if not exists pgcrypto;
create type public.member_role as enum ('owner','manager','staff');
create type public.reward_status as enum ('active','paused','archived');

create table public.organizations (
 id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 2 and 120), slug text unique,
 business_type text not null default 'other', country_code text not null default 'MA', currency_code text not null default 'MAD',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, full_name text, phone text, created_at timestamptz not null default now()
);
create table public.organization_members (
 organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 role public.member_role not null default 'staff', created_at timestamptz not null default now(),
 primary key (organization_id,user_id)
);
create table public.loyalty_programs (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, description text, stamps_required integer not null default 10 check (stamps_required between 2 and 100),
 reward_description text not null, status public.reward_status not null default 'active', created_at timestamptz not null default now()
);
create table public.customers (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 full_name text not null, phone text, email text, birthday date, consent_marketing boolean not null default false,
 created_at timestamptz not null default now(), unique (organization_id,phone)
);
create table public.loyalty_cards (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 program_id uuid not null references public.loyalty_programs(id) on delete cascade,
 customer_id uuid not null references public.customers(id) on delete cascade,
 stamp_count integer not null default 0 check (stamp_count >= 0), created_at timestamptz not null default now(),
 unique(program_id,customer_id)
);
create table public.stamp_events (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 card_id uuid not null references public.loyalty_cards(id) on delete cascade,
 created_by uuid references auth.users(id) on delete set null, note text, created_at timestamptz not null default now()
);
create table public.reward_redemptions (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 card_id uuid not null references public.loyalty_cards(id) on delete cascade,
 reward_description text not null, redeemed_by uuid references auth.users(id) on delete set null, redeemed_at timestamptz not null default now()
);
create index customers_org_created_idx on public.customers(organization_id,created_at desc);
create index cards_org_idx on public.loyalty_cards(organization_id);
create index stamps_card_idx on public.stamp_events(card_id,created_at desc);
create index redemptions_org_idx on public.reward_redemptions(organization_id,redeemed_at desc);

create or replace function public.is_org_member(target_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.organization_members m where m.organization_id=target_org and m.user_id=(select auth.uid()))
$$;
create or replace function public.has_org_role(target_org uuid, allowed public.member_role[])
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.organization_members m where m.organization_id=target_org and m.user_id=(select auth.uid()) and m.role=any(allowed))
$$;
revoke all on function public.is_org_member(uuid) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
revoke all on function public.has_org_role(uuid,public.member_role[]) from public;
grant execute on function public.has_org_role(uuid,public.member_role[]) to authenticated;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.loyalty_programs enable row level security;
alter table public.customers enable row level security;
alter table public.loyalty_cards enable row level security;
alter table public.stamp_events enable row level security;
alter table public.reward_redemptions enable row level security;
create policy "members read organizations" on public.organizations for select to authenticated using (public.is_org_member(id));
create policy "owners create organizations" on public.organizations for insert to authenticated with check (true);
create policy "owners update organizations" on public.organizations for update to authenticated using (public.has_org_role(id,array['owner']::public.member_role[])) with check (public.has_org_role(id,array['owner']::public.member_role[]));
create policy "users read own profile" on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy "users update own profile" on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy "members read memberships" on public.organization_members for select to authenticated using (public.is_org_member(organization_id));
create policy "owners manage memberships" on public.organization_members for all to authenticated using (public.has_org_role(organization_id,array['owner']::public.member_role[])) with check (public.has_org_role(organization_id,array['owner']::public.member_role[]));
create policy "members read programs" on public.loyalty_programs for select to authenticated using (public.is_org_member(organization_id));
create policy "managers manage programs" on public.loyalty_programs for all to authenticated using (public.has_org_role(organization_id,array['owner','manager']::public.member_role[])) with check (public.has_org_role(organization_id,array['owner','manager']::public.member_role[]));
create policy "members read customers" on public.customers for select to authenticated using (public.is_org_member(organization_id));
create policy "staff manage customers" on public.customers for all to authenticated using (public.has_org_role(organization_id,array['owner','manager','staff']::public.member_role[])) with check (public.has_org_role(organization_id,array['owner','manager','staff']::public.member_role[]));
create policy "members read cards" on public.loyalty_cards for select to authenticated using (public.is_org_member(organization_id));
create policy "staff manage cards" on public.loyalty_cards for all to authenticated using (public.has_org_role(organization_id,array['owner','manager','staff']::public.member_role[])) with check (public.has_org_role(organization_id,array['owner','manager','staff']::public.member_role[]));
create policy "members read stamps" on public.stamp_events for select to authenticated using (public.is_org_member(organization_id));
create policy "staff add stamps" on public.stamp_events for insert to authenticated with check (public.has_org_role(organization_id,array['owner','manager','staff']::public.member_role[]));
create policy "members read redemptions" on public.reward_redemptions for select to authenticated using (public.is_org_member(organization_id));
create policy "staff create redemptions" on public.reward_redemptions for insert to authenticated with check (public.has_org_role(organization_id,array['owner','manager','staff']::public.member_role[]));
