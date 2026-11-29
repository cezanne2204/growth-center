-- Growth Center database. Run this once in Supabase → SQL Editor → New query → Run.
-- One table holds every saved item: 2026 campaigns (plan26), tasks, data edits and settings.

create table if not exists public.records (
  coll       text        not null check (coll in ('tasks', 'plan26', 'edits', 'settings')),
  id         text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);

-- Demo access: anyone with the app link can read and edit (needed for reviewers to test saving).
alter table public.records enable row level security;
drop policy if exists "demo read"   on public.records;
drop policy if exists "demo insert" on public.records;
drop policy if exists "demo update" on public.records;
drop policy if exists "demo delete" on public.records;
create policy "demo read"   on public.records for select to anon, authenticated using (true);
create policy "demo insert" on public.records for insert to anon, authenticated with check (true);
create policy "demo update" on public.records for update to anon, authenticated using (true) with check (true);
create policy "demo delete" on public.records for delete to anon, authenticated using (true);
grant select, insert, update, delete on public.records to anon, authenticated;

-- Live updates between open browsers
do $$ begin
  alter publication supabase_realtime add table public.records;
exception when duplicate_object then null; end $$;

-- Starting data: the 2026 Chennai plan (₹10L) and three example tasks
insert into public.records (coll, id, data) values
  ('plan26', 'c26_partner', '{"name": "College partnerships + group passes", "channel": "College Partnerships", "levers": ["group_pass"], "bet": 2, "owner": "Nisha Rao", "budget": 300000, "status": "Active", "start_week": 1, "end_week": 10}'::jsonb),
  ('plan26', 'c26_amb', '{"name": "Campus ambassadors, paid per attendee", "channel": "Campus Ambassadors", "levers": ["ambassador_pay"], "bet": 4, "owner": "Meera Iyer", "budget": 200000, "status": "Active", "start_week": 1, "end_week": 12}'::jsonb),
  ('plan26', 'c26_ref', '{"name": "Rewarded referral loop", "channel": "Student Referrals", "levers": ["referral_loop"], "bet": 3, "owner": "Dev Malhotra", "budget": 120000, "status": "Active", "start_week": 3, "end_week": 12}'::jsonb),
  ('plan26', 'c26_org', '{"name": "Organic search", "channel": "Organic Search", "levers": [], "bet": null, "owner": "Arjun Verma", "budget": 60000, "status": "Active", "start_week": 1, "end_week": 12}'::jsonb),
  ('plan26', 'c26_com', '{"name": "Community groups", "channel": "Community Groups", "levers": [], "bet": null, "owner": "Dev Malhotra", "budget": 80000, "status": "Active", "start_week": 2, "end_week": 12}'::jsonb),
  ('plan26', 'c26_paid', '{"name": "Paid social, retargeting only", "channel": "Paid Social", "levers": ["retargeting"], "bet": null, "owner": "Arjun Verma", "budget": 120000, "status": "Active", "start_week": 4, "end_week": 11}'::jsonb),
  ('plan26', 'c26_cre', '{"name": "Creator partners, retargeting-led", "channel": "Creator Partners", "levers": ["retargeting"], "bet": null, "owner": "Arjun Verma", "budget": 50000, "status": "Active", "start_week": 4, "end_week": 11}'::jsonb),
  ('plan26', 'c26_show', '{"name": "Show-up and form-completion programme", "channel": "Show-up programme", "levers": [], "bet": 1, "owner": "Meera Iyer", "budget": 50000, "status": "Active", "start_week": 1, "end_week": 12}'::jsonb),
  ('plan26', 'c26_walk', '{"name": "Late-morning walk-in push", "channel": "Walk-in push", "levers": [], "bet": 5, "owner": "Nisha Rao", "budget": 20000, "status": "Active", "start_week": 12, "end_week": 12}'::jsonb),
  ('tasks', 'task_mou', '{"title": "Sign group-pass MoUs with the first 10 Chennai colleges", "owner": "Nisha Rao", "due": "2026-12-15", "campaign": "c26_partner", "status": "To do", "source": "team", "reason": "Partnerships had the highest show-up of any channel in 2025 (86%) at ₹81 per attendee.", "created": 0}'::jsonb),
  ('tasks', 'task_wa', '{"title": "Set up WhatsApp reminders at T-7, T-1 and the morning of the fest", "owner": "Meera Iyer", "due": "2026-12-20", "campaign": "c26_show", "status": "To do", "source": "team", "reason": "575 confirmed registrants did not show in 2025, and 275 people started the form but never finished.", "created": 0}'::jsonb),
  ('tasks', 'task_paid', '{"title": "Cut paid social to retargeting audiences only", "owner": "Arjun Verma", "due": "2026-12-10", "campaign": "c26_paid", "status": "To do", "source": "team", "reason": "Paid social caused 117 of 229 opt-outs in 2025 and cost ₹274 per attendee.", "created": 0}'::jsonb)
on conflict (coll, id) do nothing;
