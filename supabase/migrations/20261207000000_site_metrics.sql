-- Self-hosted counters (07/12/2026): one row per day × event × label. No personal data, no visitor
-- id, no IP. Written by POST /api/metrics (service role, rate-limited, fire-and-forget from the
-- browser), read by GET /api/metrics (content API key) or in the Supabase Table Editor.
-- First use: arrivals on /faites-vous-livrer and clicks on its button (Vercel Hobby has no custom events).
create table if not exists public.site_metrics (
  day date not null,                    -- Europe/Paris calendar day
  event text not null,                  -- landing_vue | landing_cta_click | …
  label text not null default '',       -- page, or page_position for a button
  count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (day, event, label)
);

-- Data API grants (no defaults on new tables since 30/10/2026): service role only, nothing public.
grant select, insert, update, delete on public.site_metrics to service_role;
revoke all on public.site_metrics from anon, authenticated; -- default privileges on the schema granted select
alter table public.site_metrics enable row level security;
-- No policy on purpose: anon / authenticated can neither read nor write; the service role bypasses RLS.

create or replace function public.site_metric_hit(p_event text, p_label text default '')
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.site_metrics (day, event, label, count, updated_at)
  values ((now() at time zone 'Europe/Paris')::date, p_event, coalesce(p_label, ''), 1, now())
  on conflict (day, event, label) do update set count = public.site_metrics.count + 1, updated_at = now();
$$;
revoke execute on function public.site_metric_hit(text, text) from public, anon, authenticated;
grant execute on function public.site_metric_hit(text, text) to service_role;
