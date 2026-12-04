-- Imports the 5 projects that were previously hardcoded in src/data/projects.ts (text taken
-- verbatim from the existing Innovation site). After this runs they are managed from /admin.
-- They are flagged is_legacy_static because the compiled Innovation site (/sites/innovation/work)
-- still contains its own copy; the live overlay section there skips them to avoid duplicates.
-- Re-running does nothing for projects that already exist (matched by slug).

with d as (select id from public.ecosystem_divisions where slug = 'innovation'),
c as (select slug, id from public.portfolio_categories where division_id = (select id from d)),
rows as (
  select * from (values
    ('smart-child-safety', 'Smart Child Safety', 'iot', '/img/real/raydar10.jpg', true, 1,
     'A digital platform combining incident reporting, case management and notifications, evolving toward a connected wearable for real-time location and alerts.',
     'Our flagship capability project: a digital platform combining incident reporting, case management, matching and notifications, with secure document and media storage — evolving toward a connected wearable device for real-time location and alerts. It is the clearest example of what we can build when software, mobile, AI/data and IoT come together.',
     'Communities and parents need a fast, reliable way to report, track and respond to child-safety incidents — and existing tools do not connect reporting, response and real-world location.',
     array['React Native', 'Expo', 'ESP32', 'SIM868', 'Node.js']),
    ('ub-campus-hub', 'UB Campus Hub', 'mobile-apps', '/img/ub-campus-hub.jpg', false, 2,
     'Course materials, a past-exam archive, a live campus map and push notifications in one app for University of Buea students.',
     'A mobile app bringing course materials, a past-exam archive, a live campus map and push notifications into one place for University of Buea students — built with a navy-and-gold identity tailored to the university.',
     'University of Buea students juggle course materials, past exams, campus navigation and announcements across scattered channels, with no single place to find them.',
     array['React Native', 'Expo', 'Supabase', 'Mapbox']),
    ('ycd-farmer-guide', 'YCD Farmer Guide', 'ai', '/img/ycd-farmer-guide.jpg', false, 3,
     'AI-based crop-disease diagnosis, a farmer-to-buyer marketplace and expert advisory for smallholder farmers.',
     'An agri-tech platform combining AI-based crop-disease diagnosis, a farmer-to-buyer marketplace and expert advisory — built for a national innovation funding track.',
     'Smallholder farmers often lack fast access to crop-disease diagnosis, a reliable marketplace, and expert agricultural advice.',
     array['AI / Computer Vision', 'Web Platform']),
    ('fako-land-property', 'Fako Land & Property', 'digital-platforms', '/img/fako-land-property.jpg', false, 4,
     'A real estate management platform featuring an AI-powered property finder to match buyers and tenants with listings faster.',
     'A real estate management platform for a property client, featuring an AI-powered property finder to match buyers and tenants with the right listings faster.',
     'Property seekers and owners in the Fako region lack a trustworthy digital way to list, discover and manage real estate.',
     array['Web Platform', 'AI property finder']),
    ('nooraxis', 'NOORAXIS', 'digital-platforms', '/img/nooraxis.jpg', false, 5,
     'A digital platform designed and proposed end-to-end for NOORAXIS, from problem framing to a structured build plan.',
     'A digital platform designed and proposed end-to-end for NOORAXIS — from problem framing to a structured build plan, delivered on behalf of TEKMEN Revolution.',
     'The client needed a digital platform to structure and run their operations online, without an in-house technical team to design it.',
     array['Platform design'])
  ) as t(slug, title, cat, cover, featured, ord, short_d, full_d, problem, tech)
),
ins as (
  insert into public.portfolio_projects
    (slug, title, division_id, category_id, cover_image_url, is_featured, display_order,
     short_description, full_description, problem_statement, status, is_legacy_static)
  select r.slug, r.title, (select id from d), (select id from c where c.slug = r.cat), r.cover, r.featured, r.ord,
         r.short_d, r.full_d, r.problem, 'published', true
  from rows r
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.portfolio_project_technologies (project_id, name, position)
select ins.id, t.name, t.pos - 1
from ins join rows r on r.slug = ins.slug
cross join lateral unnest(r.tech) with ordinality as t(name, pos)
on conflict do nothing;
