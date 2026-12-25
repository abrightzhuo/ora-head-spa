-- Include the customer's sign-up name and phone in the admin waitlist view.
-- Names and phones live in auth.users metadata, which is not directly exposed
-- to the browser, so the security-definer RPC reads them for active staff.

begin;

drop function if exists public.admin_list_waitlist_entries();

create function public.admin_list_waitlist_entries()
returns table (
  email text,
  full_name text,
  phone text,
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
  select
    entry.email,
    coalesce(
      nullif(btrim(user_meta.raw_user_meta_data ->> 'full_name'), ''),
      ''
    ),
    coalesce(
      nullif(btrim(user_meta.raw_user_meta_data ->> 'phone'), ''),
      nullif(btrim(user_meta.phone), ''),
      ''
    ),
    entry.locale,
    entry.created_at
  from public.waitlist_entries as entry
  left join auth.users as user_meta on user_meta.id = entry.user_id
  order by entry.created_at desc;
end;
$$;

revoke all on function public.admin_list_waitlist_entries() from public, anon, authenticated;
grant execute on function public.admin_list_waitlist_entries() to authenticated;

comment on function public.admin_list_waitlist_entries() is
  'Lists waitlist entries with customer contact details for active staff in the admin dashboard.';

notify pgrst, 'reload schema';

commit;
