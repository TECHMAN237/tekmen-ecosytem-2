-- =====================================================================================
-- TEKMEN Revolution — Unified portfolio & ecosystem CMS
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe to re-run: every
-- object is created with IF NOT EXISTS / OR REPLACE / ON CONFLICT.
--
-- Security model
--   * Public (anon) visitors can read: divisions, active categories, PUBLISHED projects,
--     and only the media/technologies attached to published projects.
--   * Only users listed in public.admin_users can create / edit / delete / publish.
--   * No service-role key is needed by the app. Server functions act with the caller's JWT.
-- =====================================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- administrators ----
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

drop policy if exists "admin_users: read own row" on public.admin_users;
create policy "admin_users: read own row" on public.admin_users
  for select to authenticated using (user_id = auth.uid());
-- Deliberately NO insert/update/delete policy: admins are granted from the SQL editor only.

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------- shared helpers ----
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ------------------------------------------------------------ ecosystem divisions ----
create table if not exists public.ecosystem_divisions (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       text not null check (char_length(name) between 1 and 80),
  tagline    text check (char_length(tagline) <= 160),
  position   int  not null default 0,
  created_at timestamptz not null default now()
);

insert into public.ecosystem_divisions (slug, name, tagline, position) values
  ('agency',     'TEKMEN Agency',               'Digital Presence & Creative Services', 1),
  ('innovation', 'TEKMEN Innovation Solutions', 'Technology Solutions',                 2),
  ('team',       'TEKMEN Team',                 'Competitive Innovation',               3),
  ('community',  'TEKMEN Community',            'Technology Community & Talent',        4)
on conflict (slug) do update set name = excluded.name, tagline = excluded.tagline, position = excluded.position;

-- ------------------------------------------------------------------- categories ----
create table if not exists public.portfolio_categories (
  id          uuid primary key default gen_random_uuid(),
  division_id uuid not null references public.ecosystem_divisions (id) on delete cascade,
  slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null check (char_length(name) between 1 and 60),
  position    int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (division_id, slug)
);
create index if not exists portfolio_categories_division_idx on public.portfolio_categories (division_id, position);

insert into public.portfolio_categories (division_id, slug, name, position)
select d.id, c.slug, c.name, c.position
from (values
  ('agency', 'graphic-design', 'Graphic Design', 1), ('agency', 'branding', 'Branding', 2),
  ('agency', 'video-editing', 'Video Editing', 3), ('agency', 'web-development', 'Web Development', 4),
  ('agency', 'digital-marketing', 'Digital Marketing', 5),
  ('innovation', 'web-apps', 'Web Apps', 1), ('innovation', 'mobile-apps', 'Mobile Apps', 2),
  ('innovation', 'ai', 'AI', 3), ('innovation', 'iot', 'IoT', 4), ('innovation', 'digital-platforms', 'Digital Platforms', 5),
  ('team', 'hackathons', 'Hackathons', 1), ('team', 'competitions', 'Competitions', 2),
  ('team', 'events', 'Events', 3), ('team', 'achievements', 'Achievements', 4),
  ('community', 'community-projects', 'Community Projects', 1), ('community', 'events', 'Events', 2),
  ('community', 'initiatives', 'Initiatives', 3), ('community', 'collaborations', 'Collaborations', 4)
) as c(division, slug, name, position)
join public.ecosystem_divisions d on d.slug = c.division
on conflict (division_id, slug) do nothing;

-- ------------------------------------------------------------------------ media ----
create table if not exists public.portfolio_media (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('image', 'video')),
  source       text not null default 'upload'
               check (source in ('upload', 'website_preview', 'screenshot', 'ai_generated', 'external')),
  bucket       text,
  storage_path text unique,
  url          text not null check (url ~ '^(https?://|/)'),
  file_name    text check (char_length(file_name) <= 255),
  mime_type    text,
  size_bytes   bigint check (size_bytes is null or size_bytes >= 0),
  width        int,
  height       int,
  alt_text     text check (char_length(alt_text) <= 300),
  uploaded_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- Stored files must have a storage path; only "external" items (e.g. YouTube URLs) may omit it.
  constraint portfolio_media_storage_chk check (source = 'external' or storage_path is not null)
);
create index if not exists portfolio_media_created_idx on public.portfolio_media (created_at desc);
create index if not exists portfolio_media_kind_idx on public.portfolio_media (kind);
drop trigger if exists portfolio_media_updated on public.portfolio_media;
create trigger portfolio_media_updated before update on public.portfolio_media
  for each row execute function public.tg_set_updated_at();

-- --------------------------------------------------------------------- projects ----
create table if not exists public.portfolio_projects (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(btrim(title)) between 1 and 200),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  short_description text check (char_length(short_description) <= 600),
  full_description  text check (char_length(full_description) <= 20000),
  problem_statement text check (char_length(problem_statement) <= 5000),
  solution_overview text check (char_length(solution_overview) <= 5000),
  key_features      text[] not null default '{}',
  division_id       uuid not null references public.ecosystem_divisions (id) on delete restrict,
  category_id       uuid references public.portfolio_categories (id) on delete set null,
  project_type      text check (char_length(project_type) <= 80),
  cover_media_id    uuid,
  cover_image_url   text check (cover_image_url ~ '^(https?://|/)'),
  website_url       text check (website_url ~ '^https?://'),
  demo_url          text check (demo_url ~ '^https?://'),
  github_url        text check (github_url ~ '^https?://'),
  client_name       text check (char_length(client_name) <= 120),
  project_date      date,
  status            text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_featured       boolean not null default false,
  display_order     int not null default 0,
  seo_title         text check (char_length(seo_title) <= 120),
  seo_description   text check (char_length(seo_description) <= 320),
  website_preview   jsonb,          -- metadata extracted server-side from website_url
  is_legacy_static  boolean not null default false, -- also hardcoded in a compiled sister site
  created_by        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  published_at      timestamptz,
  constraint portfolio_projects_cover_media_fk foreign key (cover_media_id)
    references public.portfolio_media (id) on delete set null
);
create index if not exists portfolio_projects_public_idx
  on public.portfolio_projects (status, division_id, display_order, published_at desc);
create index if not exists portfolio_projects_category_idx on public.portfolio_projects (category_id);
create index if not exists portfolio_projects_featured_idx on public.portfolio_projects (is_featured) where is_featured;
create index if not exists portfolio_projects_updated_idx on public.portfolio_projects (updated_at desc);
create index if not exists portfolio_projects_cover_idx on public.portfolio_projects (cover_media_id);

drop trigger if exists portfolio_projects_updated on public.portfolio_projects;
create trigger portfolio_projects_updated before update on public.portfolio_projects
  for each row execute function public.tg_set_updated_at();

-- Server-side guards: category must belong to the project's division; stamp published_at.
create or replace function public.tg_portfolio_projects_guard()
returns trigger language plpgsql as $$
begin
  if new.category_id is not null and not exists (
    select 1 from public.portfolio_categories c where c.id = new.category_id and c.division_id = new.division_id
  ) then
    raise exception 'Category does not belong to the selected division' using errcode = '23514';
  end if;
  new.title := btrim(new.title);
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
drop trigger if exists portfolio_projects_guard on public.portfolio_projects;
create trigger portfolio_projects_guard before insert or update on public.portfolio_projects
  for each row execute function public.tg_portfolio_projects_guard();

-- ------------------------------------------------------- project ↔ media (gallery) ----
create table if not exists public.portfolio_project_media (
  project_id uuid not null references public.portfolio_projects (id) on delete cascade,
  media_id   uuid not null references public.portfolio_media (id) on delete cascade,
  position   int  not null default 0,
  primary key (project_id, media_id)
);
create index if not exists portfolio_project_media_media_idx on public.portfolio_project_media (media_id);

-- ------------------------------------------------------------------ technologies ----
create table if not exists public.portfolio_project_technologies (
  project_id uuid not null references public.portfolio_projects (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  position   int  not null default 0,
  primary key (project_id, name)
);

-- ------------------------------------------------------------------ AI history ----
create table if not exists public.ai_generation_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid default auth.uid() references auth.users (id) on delete set null,
  project_id uuid references public.portfolio_projects (id) on delete set null,
  action     text not null check (char_length(action) <= 60),
  input      jsonb,
  output     jsonb,
  provider   text,
  model      text,
  created_at timestamptz not null default now()
);
create index if not exists ai_generation_history_created_idx on public.ai_generation_history (created_at desc);

-- -------------------------------------------------------------- activity log ----
create table if not exists public.admin_activity_logs (
  id          bigint generated always as identity primary key,
  user_id     uuid default auth.uid(),
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  summary     text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists admin_activity_logs_created_idx on public.admin_activity_logs (created_at desc);

-- Activity is recorded by triggers, so it can't be skipped or forged from the client.
create or replace function public.tg_log_project_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare act text;
begin
  if tg_op = 'INSERT' then
    act := case when new.status = 'published' then 'published' else 'created' end;
    insert into admin_activity_logs (user_id, action, entity_type, entity_id, summary)
    values (auth.uid(), act, 'project', new.id, new.title);
    return new;
  elsif tg_op = 'UPDATE' then
    act := case
      when new.status = 'published' and old.status <> 'published' then 'published'
      when old.status = 'published' and new.status <> 'published' then 'unpublished'
      else 'updated' end;
    -- collapse noisy consecutive saves of the same project by the same user within 2 minutes
    if act = 'updated' and exists (
      select 1 from admin_activity_logs l where l.entity_id = new.id and l.action in ('updated', 'created')
        and l.user_id is not distinct from auth.uid() and l.created_at > now() - interval '2 minutes'
    ) then return new; end if;
    insert into admin_activity_logs (user_id, action, entity_type, entity_id, summary)
    values (auth.uid(), act, 'project', new.id, new.title);
    return new;
  else
    insert into admin_activity_logs (user_id, action, entity_type, entity_id, summary)
    values (auth.uid(), 'deleted', 'project', old.id, old.title);
    return old;
  end if;
end $$;
drop trigger if exists portfolio_projects_activity on public.portfolio_projects;
create trigger portfolio_projects_activity after insert or update or delete on public.portfolio_projects
  for each row execute function public.tg_log_project_activity();

create or replace function public.tg_log_media_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into admin_activity_logs (user_id, action, entity_type, entity_id, summary, details)
    values (auth.uid(), 'uploaded', 'media', new.id, coalesce(new.file_name, new.url), jsonb_build_object('kind', new.kind, 'source', new.source));
    return new;
  else
    insert into admin_activity_logs (user_id, action, entity_type, entity_id, summary)
    values (auth.uid(), 'deleted', 'media', old.id, coalesce(old.file_name, old.url));
    return old;
  end if;
end $$;
drop trigger if exists portfolio_media_activity on public.portfolio_media;
create trigger portfolio_media_activity after insert or delete on public.portfolio_media
  for each row execute function public.tg_log_media_activity();

-- ------------------------------------------------------- visibility helpers ----
create or replace function public.project_is_published(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from portfolio_projects where id = p_id and status = 'published');
$$;

create or replace function public.media_is_public(m_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from portfolio_projects p where p.cover_media_id = m_id and p.status = 'published')
      or exists (select 1 from portfolio_project_media pm join portfolio_projects p on p.id = pm.project_id
                 where pm.media_id = m_id and p.status = 'published');
$$;

-- Where is a media item used? (admin delete-protection in the Media Library)
create or replace function public.media_usage(m_id uuid)
returns table (project_id uuid, title text, status text, as_cover boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.title, p.status, true from portfolio_projects p where p.cover_media_id = m_id and public.is_admin()
  union
  select p.id, p.title, p.status, false from portfolio_project_media pm join portfolio_projects p on p.id = pm.project_id
  where pm.media_id = m_id and public.is_admin();
$$;
grant execute on function public.media_usage(uuid) to authenticated;

-- Atomic save: project row + technologies + gallery order in one transaction.
-- SECURITY INVOKER, so every statement is still checked by the RLS policies below.
-- The slug is made unique automatically (my-project, my-project-2, ...).
create or replace function public.save_portfolio_project(payload jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  pid  uuid := nullif(payload->>'id', '')::uuid;
  base text := coalesce(nullif(btrim(payload->>'slug'), ''), 'project');
  s    text;
  n    int := 1;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  s := base;
  while exists (select 1 from portfolio_projects where slug = s and id is distinct from pid) loop
    n := n + 1; s := base || '-' || n;
  end loop;

  if pid is null then
    insert into portfolio_projects (title, slug, division_id) values (payload->>'title', s, (payload->>'division_id')::uuid)
    returning id into pid;
  end if;

  update portfolio_projects set
    title             = payload->>'title',
    slug              = s,
    division_id       = (payload->>'division_id')::uuid,
    category_id       = nullif(payload->>'category_id', '')::uuid,
    short_description = nullif(btrim(payload->>'short_description'), ''),
    full_description  = nullif(btrim(payload->>'full_description'), ''),
    problem_statement = nullif(btrim(payload->>'problem_statement'), ''),
    solution_overview = nullif(btrim(payload->>'solution_overview'), ''),
    key_features      = coalesce(array(select btrim(x) from jsonb_array_elements_text(coalesce(payload->'key_features', '[]'::jsonb)) x where btrim(x) <> ''), '{}'),
    project_type      = nullif(btrim(payload->>'project_type'), ''),
    cover_media_id    = nullif(payload->>'cover_media_id', '')::uuid,
    cover_image_url   = nullif(btrim(payload->>'cover_image_url'), ''),
    website_url       = nullif(btrim(payload->>'website_url'), ''),
    demo_url          = nullif(btrim(payload->>'demo_url'), ''),
    github_url        = nullif(btrim(payload->>'github_url'), ''),
    client_name       = nullif(btrim(payload->>'client_name'), ''),
    project_date      = nullif(payload->>'project_date', '')::date,
    status            = coalesce(nullif(payload->>'status', ''), 'draft'),
    is_featured       = coalesce((payload->>'is_featured')::boolean, false),
    display_order     = coalesce((payload->>'display_order')::int, 0),
    seo_title         = nullif(btrim(payload->>'seo_title'), ''),
    seo_description   = nullif(btrim(payload->>'seo_description'), ''),
    website_preview   = case when jsonb_typeof(payload->'website_preview') = 'object' then payload->'website_preview' else null end
  where id = pid;
  if not found then
    raise exception 'Project not found' using errcode = 'P0002';
  end if;

  delete from portfolio_project_technologies where project_id = pid;
  insert into portfolio_project_technologies (project_id, name, position)
  select pid, btrim(x.v), (x.o - 1)::int
  from jsonb_array_elements_text(coalesce(payload->'technologies', '[]'::jsonb)) with ordinality as x(v, o)
  where btrim(x.v) <> ''
  on conflict do nothing;

  delete from portfolio_project_media where project_id = pid;
  insert into portfolio_project_media (project_id, media_id, position)
  select pid, x.v::uuid, (x.o - 1)::int
  from jsonb_array_elements_text(coalesce(payload->'gallery', '[]'::jsonb)) with ordinality as x(v, o)
  on conflict do nothing;

  return pid;
end $$;
revoke all on function public.save_portfolio_project(jsonb) from public, anon;
grant execute on function public.save_portfolio_project(jsonb) to authenticated;

-- ------------------------------------------------------------------------ RLS ----
alter table public.ecosystem_divisions            enable row level security;
alter table public.portfolio_categories           enable row level security;
alter table public.portfolio_media                enable row level security;
alter table public.portfolio_projects             enable row level security;
alter table public.portfolio_project_media        enable row level security;
alter table public.portfolio_project_technologies enable row level security;
alter table public.ai_generation_history          enable row level security;
alter table public.admin_activity_logs            enable row level security;

-- divisions
drop policy if exists "divisions: public read" on public.ecosystem_divisions;
create policy "divisions: public read" on public.ecosystem_divisions for select using (true);
drop policy if exists "divisions: admin write" on public.ecosystem_divisions;
create policy "divisions: admin write" on public.ecosystem_divisions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- categories
drop policy if exists "categories: public read active" on public.portfolio_categories;
create policy "categories: public read active" on public.portfolio_categories for select
  using (is_active or public.is_admin());
drop policy if exists "categories: admin write" on public.portfolio_categories;
create policy "categories: admin write" on public.portfolio_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- projects
drop policy if exists "projects: public read published" on public.portfolio_projects;
create policy "projects: public read published" on public.portfolio_projects for select
  using (status = 'published' or public.is_admin());
drop policy if exists "projects: admin insert" on public.portfolio_projects;
create policy "projects: admin insert" on public.portfolio_projects for insert to authenticated with check (public.is_admin());
drop policy if exists "projects: admin update" on public.portfolio_projects;
create policy "projects: admin update" on public.portfolio_projects for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "projects: admin delete" on public.portfolio_projects;
create policy "projects: admin delete" on public.portfolio_projects for delete to authenticated using (public.is_admin());

-- media
drop policy if exists "media: public read when used by published project" on public.portfolio_media;
create policy "media: public read when used by published project" on public.portfolio_media for select
  using (public.is_admin() or public.media_is_public(id));
drop policy if exists "media: admin write" on public.portfolio_media;
create policy "media: admin write" on public.portfolio_media for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- gallery links
drop policy if exists "project_media: public read published" on public.portfolio_project_media;
create policy "project_media: public read published" on public.portfolio_project_media for select
  using (public.is_admin() or public.project_is_published(project_id));
drop policy if exists "project_media: admin write" on public.portfolio_project_media;
create policy "project_media: admin write" on public.portfolio_project_media for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- technologies
drop policy if exists "technologies: public read published" on public.portfolio_project_technologies;
create policy "technologies: public read published" on public.portfolio_project_technologies for select
  using (public.is_admin() or public.project_is_published(project_id));
drop policy if exists "technologies: admin write" on public.portfolio_project_technologies;
create policy "technologies: admin write" on public.portfolio_project_technologies for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- AI history (written by the /api/ai function using the caller's own JWT)
drop policy if exists "ai_history: admin read" on public.ai_generation_history;
create policy "ai_history: admin read" on public.ai_generation_history for select to authenticated using (public.is_admin());
drop policy if exists "ai_history: admin insert" on public.ai_generation_history;
create policy "ai_history: admin insert" on public.ai_generation_history for insert to authenticated
  with check (public.is_admin() and user_id = auth.uid());

-- activity log: read-only for admins; rows are written by SECURITY DEFINER triggers
drop policy if exists "activity: admin read" on public.admin_activity_logs;
create policy "activity: admin read" on public.admin_activity_logs for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------- storage ----
-- Public-read bucket: files are served by URL (needed by the public site and the sister
-- sites). Paths are random UUIDs, so unpublished files are not discoverable by listing.
-- Writes are admin-only. 50 MB matches the Supabase Free plan's global upload limit;
-- raise both here and in Project Settings → Storage if you are on a paid plan.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio-media: admin read" on storage.objects;
create policy "portfolio-media: admin read" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin());
drop policy if exists "portfolio-media: admin insert" on storage.objects;
create policy "portfolio-media: admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-media' and public.is_admin());
drop policy if exists "portfolio-media: admin update" on storage.objects;
create policy "portfolio-media: admin update" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin()) with check (bucket_id = 'portfolio-media' and public.is_admin());
drop policy if exists "portfolio-media: admin delete" on storage.objects;
create policy "portfolio-media: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin());
