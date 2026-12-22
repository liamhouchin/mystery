-- Run once as the Supabase database owner. Re-running replaces the named job.
create extension if not exists pg_cron;
select cron.schedule('expire-games', '17 3 * * *',
  $$delete from public.games where created_at < now() - interval '7 days'$$);
-- Planned parties and their replies go a week after the party was due to start.
select cron.schedule('expire-events', '19 3 * * *',
  $$delete from public.events where starts_at < now() - interval '7 days'$$);
