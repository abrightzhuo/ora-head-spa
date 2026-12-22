-- Coming-soon waitlist.
-- Customers join through the security-definer RPC below, which uses the
-- authenticated user's confirmed email. No table grants are given to
-- anon / authenticated.

begin;

create table if not exists public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null unique
    check (email = lower(email) and char_length(email) between 3 and 320),
  locale text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists waitlist_entries_user_idx
  on public.waitlist_entries (user_id)
  where user_id is not null;

create index if not exists waitlist_entries_created_idx
  on public.waitlist_entries (created_at desc);

alter table public.waitlist_entries enable row level security;

revoke all on table public.waitlist_entries from anon, authenticated;

create or replace function public.join_waitlist(p_locale text default 'en')
returns table (joined_email text, joined_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_locale text;
  v_created_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  select lower(btrim(u.email))
    into v_email
  from auth.users as u
  where u.id = v_user_id
    and u.email_confirmed_at is not null;

  if v_email is null or v_email = '' then
    raise exception 'email_confirmation_required' using errcode = '28000';
  end if;

  v_locale := case
    when p_locale in ('en', 'zh', 'zh-TW', 'es', 'fr', 'ja', 'ko', 'de', 'ru')
      then p_locale
    else 'en'
  end;

  insert into public.waitlist_entries as entry (email, user_id, locale)
  values (v_email, v_user_id, v_locale)
  on conflict (email) do update
    set user_id = excluded.user_id,
        locale = excluded.locale,
        updated_at = now()
  returning entry.email, entry.created_at
    into v_email, v_created_at;

  return query select v_email, v_created_at;
end;
$$;

revoke all on function public.join_waitlist(text) from public, anon, authenticated;
grant execute on function public.join_waitlist(text) to authenticated;

comment on table public.waitlist_entries is
  'People who asked to be notified when ORA opens.';
comment on function public.join_waitlist(text) is
  'Adds the signed-in customer email to the coming-soon waitlist.';

commit;
