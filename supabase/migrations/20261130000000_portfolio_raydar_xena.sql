-- Portfolio content update requested by the founder (2026-11-30):
--   • NOORAXIS and YCD Farmer Guide are no longer shown as completed work → ARCHIVED (not deleted,
--     so they can be restored from /admin at any time).
--   • "Smart Child Safety" is now presented under its product name RAYDAR (text from raydar-orpin.vercel.app).
--   • XENA AI is added (text from xena-website-six.vercel.app).
-- Safe to re-run: every statement is guarded by slug / existence checks. No row is deleted except the
-- technology tags of the RAYDAR project, which are replaced by the current list.

-- 1. Archive NOORAXIS and YCD Farmer Guide
update public.portfolio_projects
   set status = 'archived', is_featured = false, updated_at = now()
 where slug in ('nooraxis', 'ycd-farmer-guide') and status <> 'archived';

-- 2. Smart Child Safety → RAYDAR
update public.portfolio_projects
   set slug = case when exists (select 1 from public.portfolio_projects where slug = 'raydar') then slug else 'raydar' end,
       title = 'RAYDAR',
       project_type = 'V1 platform · V2 wearable in development',
       cover_image_url = '/img/projects/raydar.webp',
       website_url = 'https://raydar-orpin.vercel.app/en',
       is_featured = true, display_order = 1,
       short_description = 'A connected child-safety ecosystem for African families, communities and organizations: missing and found child reports, verification, alerts and a smart safety wearable.',
       full_description = E'RAYDAR is a connected child-safety ecosystem built for African families, communities and organizations — so no parent ever has to face that silence alone. It starts with a trusted reporting platform and builds toward intelligent, connected protection.\n\nRAYDAR is a TEKMEN Revolution technology project. It was presented at the African Science Week organised by AIMS (African Institute for Mathematical Sciences), and at Carrefour Market Cameroon, where it received a special prize from PLAYCE CAMEROON.',
       problem_statement = 'When a child goes missing, the first minutes matter. Families need faster ways to report, communities need reliable information, and schools, camps and activity organizers need stronger tools to protect children during everyday activities.',
       solution_overview = 'V1 is a reporting platform for missing and found children: a parent submits the child''s details and last known location, uploads proof of relationship or authority, administrators verify the report before it is shared, and a missing report can be matched with a found report. V2 is a discreet smart wearable that adds GPS location, a one-press SOS button and safety functions designed to keep working without internet access.',
       key_features = array['Missing & found child reports', 'Verification by administrators before publication', 'Alerts and community visibility', 'Missing ↔ found report matching', 'V2 wearable: GPS location and SOS button (in development)'],
       seo_title = 'RAYDAR — Smart Child Safety Ecosystem',
       updated_at = now()
 where slug = 'smart-child-safety';

with p as (select id from public.portfolio_projects where slug = 'raydar' and title = 'RAYDAR')
delete from public.portfolio_project_technologies where project_id in (select id from p);
insert into public.portfolio_project_technologies (project_id, name, position)
select p.id, t.name, t.pos - 1
from public.portfolio_projects p
cross join lateral unnest(array['React', 'Supabase', 'PostgreSQL', 'Firebase Cloud Messaging', 'GPS', 'GSM']) with ordinality as t(name, pos)
where p.slug = 'raydar' and p.title = 'RAYDAR'
on conflict do nothing;

-- 3. XENA AI (not legacy: the compiled Innovation site has no copy of it, so its live overlay shows it too)
with d as (select id from public.ecosystem_divisions where slug = 'innovation'),
c as (select id from public.portfolio_categories where slug = 'ai' and division_id = (select id from d)),
ins as (
  insert into public.portfolio_projects
    (slug, title, division_id, category_id, project_type, cover_image_url, website_url, is_featured, display_order,
     short_description, full_description, problem_statement, solution_overview, key_features, seo_title, status, is_legacy_static)
  select 'xena-ai', 'XENA AI', (select id from d), (select id from c), 'Coming soon · waitlist open', '/img/projects/xena-ai.webp',
         'https://xena-website-six.vercel.app/', true, 2,
         'The AI companion for students: Xena helps you understand, organize, plan and stay consistent — all from a single conversation. The student speaks, Xena coordinates.',
         E'XENA AI is an AI companion for students. Instead of filling in forms, the student simply says what they need — "Remind me to study CSC305 tomorrow at 3pm" — and Xena understands the intent, the course and the time, then acts: a clear reminder, an updated schedule, an organized revision.\n\nXena is coming soon to the App Store and Google Play. Students in Cameroon can join the early-access waitlist on the XENA website.',
         'Students juggle courses, revision, homework and deadlines across scattered tools, and it is easy to lose focus and consistency.',
         'One conversation that turns words into action in three steps — you speak, Xena understands, Xena acts — plus a guide that brings you back to one priority at a time when you get distracted.',
         array['Smart reminders without forms', 'Study plans built around your courses and time', 'Useful memory for important information', 'Study and progress tracking', 'Guided revision, one priority at a time'],
         'XENA AI — The AI companion for students', 'published', false
  where exists (select 1 from d)
  on conflict (slug) do nothing
  returning id
)
insert into public.portfolio_project_technologies (project_id, name, position)
select ins.id, t.name, t.pos - 1
from ins cross join lateral unnest(array['AI assistant', 'Natural language', 'Mobile app', 'Smart reminders']) with ordinality as t(name, pos)
on conflict do nothing;
