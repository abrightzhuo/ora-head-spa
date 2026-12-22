-- Coming-soon waitlist.
-- Customers add themselves through the authenticated service-role API, so no
-- table grants are given to anon / authenticated.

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

comment on table public.waitlist_entries is
  'People who asked to be notified when ORA opens.';

commit;
