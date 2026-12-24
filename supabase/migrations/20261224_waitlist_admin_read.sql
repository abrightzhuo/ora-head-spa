-- Admin waitlist viewer.
-- Waitlist emails are private, so the table stays service-role only and staff
-- read through this security-definer RPC, gated by active staff membership.

begin;

create or replace function public.admin_list_waitlist_entries()
returns table (
  email text,
  locale text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_active_staff(auth.uid()) then
    raise exception 'staff_required' using errcode = '42501';
  end if;

  return query
  select entry.email, entry.locale, entry.created_at
  from public.waitlist_entries as entry
  order by entry.created_at desc;
end;
$$;

revoke all on function public.admin_list_waitlist_entries() from public, anon, authenticated;
grant execute on function public.admin_list_waitlist_entries() to authenticated;

comment on function public.admin_list_waitlist_entries() is
  'Lists waitlist entries for active staff in the admin dashboard.';

commit;
