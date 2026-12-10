-- =====================================================================================
-- TEKMEN Revolution: portfolio content types + visitor requests (December 2026)
--
-- 1. Official branch names (founder's decision, December 2026).
-- 2. Each portfolio entry now has a CONTENT TYPE that matches what each branch really publishes,
--    so the dashboard only asks for the information that type needs:
--      TEKMEN Revolution Agency     → visual (graphic design), video (video editing), website (Tech & Web)
--      TEKMEN Innovation Solutions  → product (technology project / case study)
--      TEKMEN Revolution Team       → competition (hackathon, competition, pitch, event) with an exact result
--      TEKMEN Revolution Community  → activity (event, initiative, community project)
-- 3. inbound_requests: "Join the Team", "Join the Community" and "Free consultation" forms are stored
--    in the database (visitors can still choose WhatsApp instead). Visitors can only SUBMIT through
--    submit_request(); only administrators can read or update requests.
-- 4. admin_invites: an invited email becomes administrator as soon as its account exists AND its
--    email address is confirmed (create it in Supabase → Authentication → Users with "Auto Confirm").
--
-- Safe to re-run (IF NOT EXISTS / OR REPLACE / ON CONFLICT / DROP … IF EXISTS).
-- =====================================================================================

-- ------------------------------------------------------------- official branch names ----
update public.ecosystem_divisions d set name = v.name, tagline = v.tagline
from (values
  ('agency',     'TEKMEN Revolution Agency',     'Digital Presence'),
  ('innovation', 'TEKMEN Innovation Solutions',  'Technology Solutions'),
  ('team',       'TEKMEN Revolution Team',       'Competitive Innovation'),
  ('community',  'TEKMEN Revolution Community',  'People & Collaboration')
) as v(slug, name, tagline)
where d.slug = v.slug;

-- The Innovation site lists six capabilities; "Custom Software" was missing.
insert into public.portfolio_categories (division_id, slug, name, position)
select d.id, 'custom-software', 'Custom Software', 6 from public.ecosystem_divisions d where d.slug = 'innovation'
on conflict (division_id, slug) do nothing;

-- Pin the search path of the shared trigger helper (Supabase security advisor: mutable search_path).
alter function public.tg_set_updated_at() set search_path = public;

-- ------------------------------------------------------------- content types ----
alter table public.portfolio_projects add column if not exists entry_type text not null default 'product';
alter table public.portfolio_projects add column if not exists result    text;  -- Team only: the exact outcome
alter table public.portfolio_projects add column if not exists location  text;  -- Team / Community events
alter table public.portfolio_projects add column if not exists video_url text;  -- YouTube / Vimeo / direct link

alter table public.portfolio_projects drop constraint if exists portfolio_projects_entry_type_chk;
alter table public.portfolio_projects add constraint portfolio_projects_entry_type_chk
  check (entry_type in ('visual', 'video', 'website', 'product', 'competition', 'activity'));
-- Participation ≠ selection ≠ finalist ≠ prize ≠ victory: each is its own value.
alter table public.portfolio_projects drop constraint if exists portfolio_projects_result_chk;
alter table public.portfolio_projects add constraint portfolio_projects_result_chk
  check (result is null or result in ('submitted', 'participation', 'selected', 'finalist', 'award', 'winner'));
alter table public.portfolio_projects drop constraint if exists portfolio_projects_location_chk;
alter table public.portfolio_projects add constraint portfolio_projects_location_chk
  check (location is null or char_length(location) <= 120);
alter table public.portfolio_projects drop constraint if exists portfolio_projects_video_url_chk;
alter table public.portfolio_projects add constraint portfolio_projects_video_url_chk
  check (video_url is null or (video_url ~ '^https?://' and char_length(video_url) <= 500));

-- Existing rows: their branch decides their type.
update public.portfolio_projects p set entry_type = case d.slug
    when 'agency' then 'website' when 'team' then 'competition' when 'community' then 'activity' else 'product' end
from public.ecosystem_divisions d
where d.id = p.division_id and p.entry_type = 'product' and d.slug <> 'innovation';

create index if not exists portfolio_projects_type_idx
  on public.portfolio_projects (entry_type, status, display_order);

-- Guard: the type must belong to the branch; Agency entries get the category of their type;
-- a result only exists for competitions.
create or replace function public.tg_portfolio_projects_guard()
returns trigger language plpgsql set search_path = public as $$
declare dslug text;
begin
  select slug into dslug from public.ecosystem_divisions where id = new.division_id;
  if not (
       (dslug = 'agency'     and new.entry_type in ('visual', 'video', 'website'))
    or (dslug = 'innovation' and new.entry_type = 'product')
    or (dslug = 'team'       and new.entry_type = 'competition')
    or (dslug = 'community'  and new.entry_type = 'activity')
  ) then
    raise exception 'This content type does not belong to the selected branch' using errcode = '23514';
  end if;
  if dslug = 'agency' and new.category_id is null then
    select c.id into new.category_id from public.portfolio_categories c
    where c.division_id = new.division_id
      and c.slug = case new.entry_type when 'visual' then 'graphic-design' when 'video' then 'video-editing' else 'web-development' end;
  end if;
  if new.category_id is not null and not exists (
    select 1 from public.portfolio_categories c where c.id = new.category_id and c.division_id = new.division_id
  ) then
    raise exception 'Category does not belong to the selected division' using errcode = '23514';
  end if;
  if new.entry_type <> 'competition' then new.result := null; end if;
  new.title := btrim(new.title);
  new.location := nullif(btrim(new.location), '');
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;

-- Atomic save (same contract as before, plus entry_type / result / location / video_url).
-- SECURITY INVOKER: every statement is still checked by Row Level Security.
create or replace function public.save_portfolio_project(payload jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  pid  uuid := nullif(payload->>'id', '')::uuid;
  base text := coalesce(nullif(btrim(payload->>'slug'), ''), 'project');
  etype text := coalesce(nullif(payload->>'entry_type', ''), 'product');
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
    insert into portfolio_projects (title, slug, division_id, entry_type)
    values (payload->>'title', s, (payload->>'division_id')::uuid, etype)
    returning id into pid;
  end if;

  update portfolio_projects set
    title             = payload->>'title',
    slug              = s,
    division_id       = (payload->>'division_id')::uuid,
    entry_type        = etype,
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
    video_url         = nullif(btrim(payload->>'video_url'), ''),
    client_name       = nullif(btrim(payload->>'client_name'), ''),
    project_date      = nullif(payload->>'project_date', '')::date,
    result            = nullif(payload->>'result', ''),
    location          = nullif(btrim(payload->>'location'), ''),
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

-- ------------------------------------------------------------- visitor requests ----
create table if not exists public.inbound_requests (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('team', 'community', 'consultation')),
  reference      text not null unique check (char_length(reference) <= 24),
  status         text not null default 'new'
                 check (status in ('new', 'reviewing', 'contacted', 'scheduled', 'accepted', 'declined', 'done', 'archived')),
  full_name      text not null check (char_length(btrim(full_name)) between 2 and 120),
  email          text check (email is null or (char_length(email) <= 200 and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$')),
  phone          text check (phone is null or char_length(phone) <= 40),
  topic          text check (topic is null or char_length(topic) <= 120),   -- skill · domain · service requested
  message        text check (message is null or char_length(message) <= 4000),
  details        jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object' and pg_column_size(details) <= 8192),
  preferred_date date,
  preferred_time text check (preferred_time is null or char_length(preferred_time) <= 60),
  scheduled_at   timestamptz,                                               -- consultation: confirmed slot
  admin_notes    text check (admin_notes is null or char_length(admin_notes) <= 4000),
  handled_by     uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint inbound_requests_contact_chk check (email is not null or phone is not null)
);
create index if not exists inbound_requests_kind_idx on public.inbound_requests (kind, status, created_at desc);
create index if not exists inbound_requests_created_idx on public.inbound_requests (created_at desc);
create index if not exists inbound_requests_email_idx on public.inbound_requests (email) where email is not null;
create index if not exists inbound_requests_phone_idx on public.inbound_requests (phone) where phone is not null;
drop trigger if exists inbound_requests_updated on public.inbound_requests;
create trigger inbound_requests_updated before update on public.inbound_requests
  for each row execute function public.tg_set_updated_at();

alter table public.inbound_requests enable row level security;
drop policy if exists "requests: admin read" on public.inbound_requests;
create policy "requests: admin read" on public.inbound_requests for select to authenticated using (public.is_admin());
drop policy if exists "requests: admin update" on public.inbound_requests;
create policy "requests: admin update" on public.inbound_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "requests: admin delete" on public.inbound_requests;
create policy "requests: admin delete" on public.inbound_requests for delete to authenticated using (public.is_admin());
-- Deliberately NO insert policy: visitors submit through submit_request() only.

-- New requests appear in the dashboard's activity feed and notifications.
create or replace function public.tg_log_request_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into admin_activity_logs (user_id, action, entity_type, entity_id, summary, details)
  values (auth.uid(), 'received', 'request', new.id, new.full_name, jsonb_build_object('kind', new.kind, 'reference', new.reference));
  return new;
end $$;
drop trigger if exists inbound_requests_activity on public.inbound_requests;
create trigger inbound_requests_activity after insert on public.inbound_requests
  for each row execute function public.tg_log_request_activity();

-- Public entry point. Validates everything server-side, limits floods, ignores bots (honeypot).
-- Returns the request reference shown to the visitor (e.g. REQ-4F9A2C, or the community member ID).
create or replace function public.submit_request(p_kind text, payload jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_name   text := btrim(coalesce(payload->>'full_name', ''));
  v_email  text := nullif(lower(btrim(coalesce(payload->>'email', ''))), '');
  v_phone  text := nullif(btrim(coalesce(payload->>'phone', '')), '');
  v_topic  text := nullif(btrim(coalesce(payload->>'topic', '')), '');
  v_msg    text := nullif(btrim(coalesce(payload->>'message', '')), '');
  v_time   text := nullif(btrim(coalesce(payload->>'preferred_time', '')), '');
  v_member text := upper(nullif(btrim(coalesce(payload->>'member_id', '')), ''));
  v_date   date;
  v_ref    text;
  v_details jsonb := '{}'::jsonb;
begin
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'Invalid request' using errcode = '22023';
  end if;
  if p_kind is null or p_kind not in ('team', 'community', 'consultation') then
    raise exception 'Unknown request type' using errcode = '22023';
  end if;
  -- Honeypot: a hidden field that people never fill. Pretend it worked, store nothing.
  if coalesce(payload->>'company_website', '') <> '' then
    return 'REQ-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Please enter your full name (2 to 120 characters).' using errcode = '22023';
  end if;
  if v_email is not null and (char_length(v_email) > 200 or v_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$') then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;
  if v_phone is not null and regexp_replace(v_phone, '[^0-9]', '', 'g') !~ '^[0-9]{8,15}$' then
    raise exception 'Please enter a valid phone number (8 to 15 digits).' using errcode = '22023';
  end if;
  if v_email is null and v_phone is null then
    raise exception 'Add an email address or a WhatsApp number so we can reply.' using errcode = '22023';
  end if;
  if v_topic is not null and char_length(v_topic) > 120 then v_topic := left(v_topic, 120); end if;
  if v_msg is not null and char_length(v_msg) > 4000 then
    raise exception 'Your message is too long (4000 characters maximum).' using errcode = '22023';
  end if;
  if v_time is not null then v_time := left(v_time, 60); end if;
  begin
    v_date := nullif(payload->>'preferred_date', '')::date;
  exception when others then
    raise exception 'The preferred date is not valid.' using errcode = '22023';
  end;
  if v_date is not null and (v_date < current_date - 1 or v_date > current_date + 730) then
    raise exception 'Choose a preferred date between today and the next two years.' using errcode = '22023';
  end if;

  -- Flood guard: the same contact cannot send more than 5 requests of one type in 10 minutes,
  -- and the whole form accepts at most 300 requests per hour.
  if (select count(*) from inbound_requests r
      where r.kind = p_kind and r.created_at > now() - interval '10 minutes'
        and ((v_email is not null and r.email = v_email) or (v_phone is not null and r.phone = v_phone))) >= 5 then
    raise exception 'You have already sent several requests. Please wait a few minutes.' using errcode = 'P0001';
  end if;
  if (select count(*) from inbound_requests r where r.created_at > now() - interval '1 hour') >= 300 then
    raise exception 'We are receiving too many requests right now. Please try again later or use WhatsApp.' using errcode = 'P0001';
  end if;

  -- Only known extra fields are kept, each one bounded.
  if p_kind = 'community' then
    v_details := jsonb_strip_nulls(jsonb_build_object(
      'level', left(nullif(btrim(payload->>'level'), ''), 40),
      'interests', (select coalesce(jsonb_agg(left(btrim(x), 60)), '[]'::jsonb)
                    from (select x from jsonb_array_elements_text(
                            case when jsonb_typeof(payload->'interests') = 'array' then payload->'interests' else '[]'::jsonb end) x
                          where btrim(x) <> '' limit 12) t)
    ));
  end if;
  if nullif(btrim(payload->>'language'), '') is not null then
    v_details := v_details || jsonb_build_object('language', left(btrim(payload->>'language'), 10));
  end if;
  if nullif(btrim(payload->>'page'), '') is not null then
    v_details := v_details || jsonb_build_object('page', left(btrim(payload->>'page'), 120));
  end if;

  -- Reference: the community badge's member ID when it is valid and unused, otherwise a new one.
  if p_kind = 'community' and v_member ~ '^TKM-[A-Z0-9]{5,10}$'
     and not exists (select 1 from inbound_requests where reference = v_member) then
    v_ref := v_member;
  else
    loop
      v_ref := case p_kind when 'community' then 'TKM-' else 'REQ-' end || upper(substr(md5(gen_random_uuid()::text), 1, 6));
      exit when not exists (select 1 from inbound_requests where reference = v_ref);
    end loop;
  end if;

  insert into inbound_requests (kind, reference, full_name, email, phone, topic, message, details, preferred_date, preferred_time)
  values (p_kind, v_ref, v_name, v_email, v_phone, v_topic, v_msg, v_details,
          case when p_kind = 'consultation' then v_date end, case when p_kind = 'consultation' then v_time end);
  return v_ref;
end $$;
revoke all on function public.submit_request(text, jsonb) from public;
grant execute on function public.submit_request(text, jsonb) to anon, authenticated;

-- ------------------------------------------------------------- administrator invites ----
create table if not exists public.admin_invites (
  email      text primary key check (email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+$'),
  created_at timestamptz not null default now()
);
alter table public.admin_invites enable row level security;
drop policy if exists "admin_invites: admin read" on public.admin_invites;
create policy "admin_invites: admin read" on public.admin_invites for select to authenticated using (public.is_admin());
-- No write policy: invites are added from the SQL editor (or by this migration).

-- The official TEKMEN Revolution address is invited by default.
insert into public.admin_invites (email) values ('techmenrevolution@gmail.com') on conflict do nothing;

create or replace function public.tg_grant_invited_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Only a CONFIRMED address counts: nobody can claim an invite by signing up with someone else's email.
  if new.email is not null and new.email_confirmed_at is not null
     and exists (select 1 from public.admin_invites i where i.email = lower(new.email)) then
    insert into public.admin_users (user_id, email) values (new.id, lower(new.email)) on conflict (user_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists grant_invited_admin on auth.users;
create trigger grant_invited_admin after insert or update of email_confirmed_at on auth.users
  for each row execute function public.tg_grant_invited_admin();

-- Accounts that already exist and are confirmed get their access now.
insert into public.admin_users (user_id, email)
select u.id, lower(u.email) from auth.users u
join public.admin_invites i on i.email = lower(u.email)
where u.email_confirmed_at is not null
on conflict (user_id) do nothing;

-- ------------------------------------------------------------- Data API grants ----
-- Recent Supabase projects no longer grant table privileges to the API roles automatically, so they are
-- declared here (harmless where they already exist). Row Level Security still decides WHICH rows each
-- role can see or change.
grant usage on schema public to anon, authenticated;
grant select on public.ecosystem_divisions, public.portfolio_categories, public.portfolio_projects,
  public.portfolio_media, public.portfolio_project_media, public.portfolio_project_technologies to anon, authenticated;
grant insert, update, delete on public.ecosystem_divisions, public.portfolio_categories, public.portfolio_projects,
  public.portfolio_media, public.portfolio_project_media, public.portfolio_project_technologies to authenticated;
grant select on public.admin_users, public.admin_activity_logs, public.admin_invites to authenticated;
grant select, insert on public.ai_generation_history to authenticated;
grant select, update, delete on public.inbound_requests to authenticated;
-- inbound_requests: no INSERT grant for anyone; visitors submit through public.submit_request() only.
grant execute on function public.project_is_published(uuid), public.media_is_public(uuid) to anon, authenticated;

-- Trigger functions are never meant to be called through the API; media_usage is for administrators only.
revoke execute on function public.tg_grant_invited_admin(), public.tg_log_media_activity(), public.tg_log_project_activity(),
  public.tg_log_request_activity(), public.tg_portfolio_projects_guard(), public.tg_set_updated_at() from public, anon, authenticated;
revoke execute on function public.media_usage(uuid) from public, anon;
