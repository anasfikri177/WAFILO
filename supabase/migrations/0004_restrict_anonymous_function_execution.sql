-- Explicitly remove anonymous execution from privileged onboarding and tenant helper functions.
revoke execute on function public.create_organization(text,text) from anon, public;
revoke execute on function public.is_org_member(uuid) from anon, public;
revoke execute on function public.has_org_role(uuid,public.member_role[]) from anon, public;

grant execute on function public.create_organization(text,text) to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid,public.member_role[]) to authenticated;
