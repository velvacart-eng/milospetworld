-- Track lead-magnet follow-up emails so the cron sequence sends once per lead.

alter table public.leads
  add column if not exists followup_sent_at timestamptz;
