-- Privacy-friendly first-party site analytics.
-- No IP addresses, raw user agents, cookies or personal data are stored.
-- Page views are written through narrow security-definer RPCs; the table
-- itself stays service-role only and staff read aggregates through one RPC.

begin;

create table if not exists public.site_analytics_views (
  id uuid primary key default gen_random_uuid(),
  view_id uuid not null unique,
  visitor_id uuid not null,
  session_id uuid not null,
  path text not null check (char_length(path) between 1 and 200),
  locale text not null default 'en' check (char_length(locale) between 2 and 16),
  device_type text not null default 'desktop'
    check (device_type in ('desktop', 'mobile', 'tablet')),
  browser text not null default 'other'
    check (browser in ('chrome', 'safari', 'edge', 'firefox', 'samsung', 'opera', 'other')),
  os text not null default 'other'
    check (os in ('windows', 'macos', 'ios', 'android', 'linux', 'chromeos', 'other')),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 120),
  utm_source text check (utm_source is null or char_length(utm_source) <= 80),
  entered_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 86400),
  scroll_depth smallint not null default 0 check (scroll_depth between 0 and 100)
);

create index if not exists site_analytics_views_entered_idx
  on public.site_analytics_views (entered_at desc);

create index if not exists site_analytics_views_path_entered_idx
  on public.site_analytics_views (path, entered_at desc);

create index if not exists site_analytics_views_session_idx
  on public.site_analytics_views (session_id, entered_at);

create index if not exists site_analytics_views_visitor_idx
  on public.site_analytics_views (visitor_id, entered_at);

create index if not exists site_analytics_views_last_seen_idx
  on public.site_analytics_views (last_seen_at desc);

alter table public.site_analytics_views enable row level security;
revoke all on table public.site_analytics_views from public, anon, authenticated;

create or replace function public.track_site_pageview(
  p_view_id uuid,
  p_visitor_id uuid,
  p_session_id uuid,
  p_path text,
  p_locale text default 'en',
  p_device_type text default 'desktop',
  p_browser text default 'other',
  p_os text default 'other',
  p_referrer_host text default null,
  p_utm_source text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_path text;
  v_locale text;
  v_device text;
  v_browser text;
  v_os text;
  v_referrer text;
  v_utm text;
begin
  if p_view_id is null or p_visitor_id is null or p_session_id is null then
    raise exception 'invalid_tracking_ids' using errcode = '22023';
  end if;

  v_path := left(
    split_part(split_part(btrim(coalesce(p_path, '')), '?', 1), '#', 1),
    200
  );
  if v_path not like '/%' then
    raise exception 'invalid_path' using errcode = '22023';
  end if;

  v_locale := case
    when p_locale in ('en', 'zh', 'zh-TW', 'es', 'fr', 'ja', 'ko', 'de', 'ru')
      then p_locale
    else 'en'
  end;
  v_device := case
    when lower(coalesce(p_device_type, '')) in ('desktop', 'mobile', 'tablet')
      then lower(p_device_type)
    else 'desktop'
  end;
  v_browser := case
    when lower(coalesce(p_browser, '')) in
      ('chrome', 'safari', 'edge', 'firefox', 'samsung', 'opera', 'other')
      then lower(p_browser)
    else 'other'
  end;
  v_os := case
    when lower(coalesce(p_os, '')) in
      ('windows', 'macos', 'ios', 'android', 'linux', 'chromeos', 'other')
      then lower(p_os)
    else 'other'
  end;
  v_referrer := nullif(left(lower(btrim(coalesce(p_referrer_host, ''))), 120), '');
  v_utm := nullif(left(lower(btrim(coalesce(p_utm_source, ''))), 80), '');

  insert into public.site_analytics_views (
    view_id,
    visitor_id,
    session_id,
    path,
    locale,
    device_type,
    browser,
    os,
    referrer_host,
    utm_source
  )
  values (
    p_view_id,
    p_visitor_id,
    p_session_id,
    v_path,
    v_locale,
    v_device,
    v_browser,
    v_os,
    v_referrer,
    v_utm
  )
  on conflict (view_id) do nothing;
end;
$$;

revoke all on function public.track_site_pageview(
  uuid, uuid, uuid, text, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.track_site_pageview(
  uuid, uuid, uuid, text, text, text, text, text, text, text
) to anon, authenticated;

create or replace function public.track_site_pageview_duration(
  p_view_id uuid,
  p_duration_seconds integer,
  p_scroll_depth integer default 0
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_view_id is null then
    raise exception 'invalid_tracking_ids' using errcode = '22023';
  end if;

  update public.site_analytics_views
  set duration_seconds = greatest(
        duration_seconds,
        least(
          greatest(coalesce(p_duration_seconds, 0), 0),
          greatest(0, floor(extract(epoch from (now() - entered_at)))::int + 5)
        )
      ),
      scroll_depth = greatest(
        scroll_depth,
        least(greatest(coalesce(p_scroll_depth, 0), 0), 100)
      ),
      last_seen_at = now()
  where view_id = p_view_id
    and entered_at >= now() - interval '24 hours';
end;
$$;

revoke all on function public.track_site_pageview_duration(uuid, integer, integer)
  from public, anon, authenticated;
grant execute on function public.track_site_pageview_duration(uuid, integer, integer)
  to anon, authenticated;

create or replace function public.admin_get_site_analytics(
  p_days integer default 30
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(1, least(365, coalesce(p_days, 30)));
  v_today date := (now() at time zone 'America/New_York')::date;
  v_since timestamptz :=
    ((v_today - (v_days - 1))::timestamp) at time zone 'America/New_York';
  v_pageviews bigint;
  v_visitors bigint;
  v_sessions bigint;
  v_new_visitors bigint;
  v_bounce_sessions bigint;
  v_avg_page_seconds numeric;
  v_avg_session_seconds numeric;
  v_active_now bigint;
begin
  if auth.uid() is null or not public.is_active_staff(auth.uid()) then
    raise exception 'staff_required' using errcode = '42501';
  end if;

  select
    count(*),
    count(distinct visitor_id),
    count(distinct session_id),
    round(coalesce(avg(duration_seconds), 0)::numeric, 0)
  into v_pageviews, v_visitors, v_sessions, v_avg_page_seconds
  from public.site_analytics_views
  where entered_at >= v_since;

  select count(*)
  into v_new_visitors
  from (
    select visitor_id
    from public.site_analytics_views
    group by visitor_id
    having min(entered_at) >= v_since
  ) as first_time_visitors;

  select count(*)
  into v_bounce_sessions
  from (
    select session_id
    from public.site_analytics_views
    where entered_at >= v_since
    group by session_id
    having count(*) = 1
  ) as bounced_sessions;

  select round(coalesce(avg(total_seconds), 0)::numeric, 0)
  into v_avg_session_seconds
  from (
    select session_id, sum(duration_seconds) as total_seconds
    from public.site_analytics_views
    where entered_at >= v_since
    group by session_id
  ) as session_totals;

  select count(distinct visitor_id)
  into v_active_now
  from public.site_analytics_views
  where last_seen_at >= now() - interval '5 minutes';

  return jsonb_build_object(
    'days', v_days,
    'summary', jsonb_build_object(
      'pageviews', v_pageviews,
      'unique_visitors', v_visitors,
      'sessions', v_sessions,
      'new_visitors', v_new_visitors,
      'returning_visitors', greatest(v_visitors - v_new_visitors, 0),
      'bounce_rate', case
        when v_sessions > 0
          then round(v_bounce_sessions::numeric * 100 / v_sessions, 1)
        else 0
      end,
      'avg_page_duration_seconds', v_avg_page_seconds,
      'avg_session_duration_seconds', v_avg_session_seconds,
      'pages_per_session', case
        when v_sessions > 0
          then round(v_pageviews::numeric / v_sessions, 2)
        else 0
      end,
      'active_now', v_active_now
    ),
    'devices', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'key', device_type,
          'views', views,
          'visitors', visitors
        )
        order by views desc
      )
      from (
        select
          device_type,
          count(*) as views,
          count(distinct visitor_id) as visitors
        from public.site_analytics_views
        where entered_at >= v_since
        group by device_type
      ) as device_rows
    ), '[]'::jsonb),
    'browsers', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'key', browser,
          'views', views,
          'visitors', visitors
        )
        order by views desc
      )
      from (
        select
          browser,
          count(*) as views,
          count(distinct visitor_id) as visitors
        from public.site_analytics_views
        where entered_at >= v_since
        group by browser
      ) as browser_rows
    ), '[]'::jsonb),
    'os', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'key', os,
          'views', views,
          'visitors', visitors
        )
        order by views desc
      )
      from (
        select
          os,
          count(*) as views,
          count(distinct visitor_id) as visitors
        from public.site_analytics_views
        where entered_at >= v_since
        group by os
      ) as os_rows
    ), '[]'::jsonb),
    'locales', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'key', locale,
          'views', views,
          'visitors', visitors
        )
        order by views desc
      )
      from (
        select
          locale,
          count(*) as views,
          count(distinct visitor_id) as visitors
        from public.site_analytics_views
        where entered_at >= v_since
        group by locale
      ) as locale_rows
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'key', source,
          'views', views,
          'visitors', visitors
        )
        order by views desc
      )
      from (
        select
          coalesce(
            nullif(utm_source, ''),
            nullif(referrer_host, ''),
            'direct'
          ) as source,
          count(*) as views,
          count(distinct visitor_id) as visitors
        from public.site_analytics_views
        where entered_at >= v_since
        group by 1
        order by count(*) desc
        limit 10
      ) as source_rows
    ), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'date', to_char(v_today - g.n, 'YYYY-MM-DD'),
          'views', coalesce(d.views, 0),
          'visitors', coalesce(d.visitors, 0),
          'sessions', coalesce(d.sessions, 0)
        )
        order by v_today - g.n
      )
      from generate_series(0, v_days - 1) as g(n)
      left join (
        select
          (entered_at at time zone 'America/New_York')::date as day,
          count(*) as views,
          count(distinct visitor_id) as visitors,
          count(distinct session_id) as sessions
        from public.site_analytics_views
        where entered_at >= v_since
        group by 1
      ) as d on d.day = v_today - g.n
    ), '[]'::jsonb),
    'hours', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'hour', g.n,
          'views', coalesce(h.views, 0)
        )
        order by g.n
      )
      from generate_series(0, 23) as g(n)
      left join (
        select
          extract(hour from (entered_at at time zone 'America/New_York'))::int as hour,
          count(*) as views
        from public.site_analytics_views
        where entered_at >= v_since
        group by 1
      ) as h on h.hour = g.n
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'path', path,
          'views', views,
          'visitors', visitors,
          'avg_duration_seconds', avg_duration_seconds,
          'avg_scroll_depth', avg_scroll_depth,
          'total_duration_seconds', total_duration_seconds
        )
        order by views desc
      )
      from (
        select
          path,
          count(*) as views,
          count(distinct visitor_id) as visitors,
          round(avg(duration_seconds)::numeric, 0)::int as avg_duration_seconds,
          round(avg(scroll_depth)::numeric, 0)::int as avg_scroll_depth,
          sum(duration_seconds)::bigint as total_duration_seconds
        from public.site_analytics_views
        where entered_at >= v_since
        group by path
        order by count(*) desc
        limit 25
      ) as page_rows
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_get_site_analytics(integer)
  from public, anon, authenticated;
grant execute on function public.admin_get_site_analytics(integer)
  to authenticated;

comment on table public.site_analytics_views is
  'First-party page views for admin website analytics. Stores no IP, user agent, cookies or personal data.';
comment on function public.admin_get_site_analytics(integer) is
  'Aggregated website analytics for active staff in the admin dashboard.';

notify pgrst, 'reload schema';

commit;
