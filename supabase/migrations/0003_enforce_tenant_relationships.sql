-- Enforce tenant consistency across related records.
alter table public.loyalty_programs
  add constraint loyalty_programs_org_id_unique unique (organization_id, id);
alter table public.customers
  add constraint customers_org_id_unique unique (organization_id, id);
alter table public.loyalty_cards
  add constraint loyalty_cards_org_id_unique unique (organization_id, id);

alter table public.loyalty_cards
  add constraint loyalty_cards_program_same_org_fk
  foreign key (organization_id, program_id)
  references public.loyalty_programs (organization_id, id) on delete cascade;
alter table public.loyalty_cards
  add constraint loyalty_cards_customer_same_org_fk
  foreign key (organization_id, customer_id)
  references public.customers (organization_id, id) on delete cascade;
alter table public.stamp_events
  add constraint stamp_events_card_same_org_fk
  foreign key (organization_id, card_id)
  references public.loyalty_cards (organization_id, id) on delete cascade;
alter table public.reward_redemptions
  add constraint redemptions_card_same_org_fk
  foreign key (organization_id, card_id)
  references public.loyalty_cards (organization_id, id) on delete cascade;
