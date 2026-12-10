// npm run test:db
// Runs the real migrations in PGlite (Postgres compiled to WASM) with stubbed Supabase auth/storage
// schemas, then verifies RLS and the RPC/trigger behaviour as anon, a non-admin user and an admin.
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.argv[2] ?? process.cwd()
const mig = f => readFileSync(join(root, 'supabase', 'migrations', f), 'utf8')
const db = new PGlite({ extensions: { pgcrypto } })
let pass = 0, fail = 0
const ok = (cond, msg) => { if (cond) { pass++; console.log('  âœ“', msg) } else { fail++; console.log('  âœ—', msg) } }
const throws = async (fn, re, msg) => { try { await fn(); ok(false, msg + ' (did not throw)') } catch (e) { ok(re.test(e.message), `${msg} â†’ "${e.message.slice(0, 90)}"`) } }

const ADMIN = '11111111-1111-1111-1111-111111111111', USER = '22222222-2222-2222-2222-222222222222'
async function as(role, sub) {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [sub ?? ''])
  if (role) await db.exec(`set role ${role}`)
}
const one = async (sql, p) => (await db.query(sql, p)).rows[0]
const count = async (sql, p) => Number((await one(sql, p)).n)

// ---- Supabase-like environment --------------------------------------------------------
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  insert into auth.users values ('${ADMIN}', 'owner@example.com'), ('${USER}', 'someone@example.com');
`)

console.log('Migrations')
await db.exec(mig('20261116000000_portfolio_cms.sql')); ok(true, 'schema migration applied')
await db.exec(mig('20261116000100_seed_existing_projects.sql')); ok(true, 'seed migration applied')
await db.exec(mig('20261116000000_portfolio_cms.sql')); await db.exec(mig('20261116000100_seed_existing_projects.sql')); ok(true, 'both migrations are re-runnable')
ok(await count('select count(*) n from ecosystem_divisions') === 4, '4 divisions')
ok(await count('select count(*) n from portfolio_categories') === 18, '18 categories')
ok(await count(`select count(*) n from portfolio_projects where status='published' and is_legacy_static`) === 5, '5 seeded projects, published, flagged legacy')
ok(await count('select count(*) n from portfolio_project_technologies') === 14, 'seeded technologies (no duplicates after re-run)')
ok((await one(`select public from storage.buckets where id='portfolio-media'`)).public === true, 'storage bucket created')
await db.exec(`insert into admin_users (user_id, email) values ('${ADMIN}', 'owner@example.com')`)

const innov = (await one(`select id from ecosystem_divisions where slug='innovation'`)).id
const agency = (await one(`select id from ecosystem_divisions where slug='agency'`)).id
const webApps = (await one(`select c.id from portfolio_categories c where c.slug='web-apps'`)).id
const branding = (await one(`select c.id from portfolio_categories c where c.slug='branding'`)).id

console.log('Anonymous visitor')
await as('anon')
ok(await count('select count(*) n from portfolio_projects') === 5, 'sees only the 5 published projects')
ok((await one('select public.is_admin() a')).a === false, 'is_admin() = false')
await throws(() => db.query(`insert into portfolio_projects (title, slug, division_id) values ('x','x',$1)`, [innov]), /row-level security/, 'cannot insert projects')
await throws(() => db.query(`select save_portfolio_project('{}'::jsonb)`), /permission denied/, 'cannot call save_portfolio_project')
ok(await count('select count(*) n from admin_activity_logs') === 0, 'cannot read activity logs')
const upd = await db.query(`update portfolio_projects set title='hacked'`); ok(upd.affectedRows === 0, 'updates affect 0 rows')
await throws(() => db.query(`insert into storage.objects (bucket_id, name) values ('portfolio-media','x.jpg')`), /row-level security/, 'cannot upload to storage')

console.log('Signed-in user who is NOT an admin')
await as('authenticated', USER)
ok((await one('select public.is_admin() a')).a === false, 'is_admin() = false')
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ title: 'X', division_id: innov })]), /Not authorized/, 'save_portfolio_project refuses')
await throws(() => db.query(`insert into portfolio_media (kind, source, url, storage_path) values ('image','upload','https://x/y.jpg','y.jpg')`), /row-level security/, 'cannot create media')
await throws(() => db.query(`insert into storage.objects (bucket_id, name) values ('portfolio-media','x.jpg')`), /row-level security/, 'cannot upload to storage')
await throws(() => db.query(`insert into admin_users (user_id) values ($1)`, [USER]), /row-level security/, 'cannot make itself admin')
ok(await count('select count(*) n from portfolio_projects') === 5, 'sees only published projects')

console.log('Administrator')
await as('authenticated', ADMIN)
ok((await one('select public.is_admin() a')).a === true, 'is_admin() = true')
await db.query(`insert into storage.objects (bucket_id, name) values ('portfolio-media','images/2026/11/a.jpg')`); ok(true, 'can upload to storage')
const m1 = (await one(`insert into portfolio_media (kind, source, bucket, storage_path, url, file_name) values ('image','upload','portfolio-media','images/a.jpg','https://cdn/a.jpg','a.jpg') returning id`)).id
const m2 = (await one(`insert into portfolio_media (kind, source, url, file_name) values ('video','external','https://youtu.be/abc','yt') returning id`)).id
await throws(() => db.query(`insert into portfolio_media (kind, source, url) values ('image','upload','https://cdn/no-path.jpg')`), /portfolio_media_storage_chk/, 'uploaded media must have a storage path')
const payload = { title: 'Student Housing Finder', slug: 'student-housing-finder', division_id: innov, category_id: webApps, short_description: 'Find rooms.', key_features: ['Search by city', ' ', 'Owner listings'],
  technologies: ['React', 'Supabase', 'React'], gallery: [m2, m1], cover_media_id: m1, website_url: 'https://example.com', status: 'draft', website_preview: { title: 'Example' } }
const pid = (await one(`select save_portfolio_project($1::jsonb) id`, [JSON.stringify(payload)])).id
ok(!!pid, 'creates a draft through the RPC')
const p = await one('select * from portfolio_projects where id=$1', [pid])
ok(p.status === 'draft' && p.published_at === null, 'draft has no published_at')
ok(JSON.stringify(p.key_features) === JSON.stringify(['Search by city', 'Owner listings']), 'blank features dropped')
ok(await count('select count(*) n from portfolio_project_technologies where project_id=$1', [pid]) === 2, 'duplicate technologies ignored')
ok((await db.query('select media_id from portfolio_project_media where project_id=$1 order by position', [pid])).rows.map(r => r.media_id).join() === [m2, m1].join(), 'gallery order stored')
const pid2 = (await one(`select save_portfolio_project($1::jsonb) id`, [JSON.stringify({ ...payload, gallery: [] })])).id
ok((await one('select slug from portfolio_projects where id=$1', [pid2])).slug === 'student-housing-finder-2', 'duplicate slug becomes -2')
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ ...payload, id: pid, category_id: branding })]), /does not belong/, 'category from another division is rejected')
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ ...payload, id: pid, website_url: 'javascript:alert(1)' })]), /check constraint/, 'javascript: URL rejected by the database')
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ ...payload, id: pid, status: 'live' })]), /check constraint/, 'invalid status rejected')
const usage = (await db.query('select * from media_usage($1)', [m1])).rows
console.log('    media_usage rows:', JSON.stringify(usage.map(u => [u.project_id === pid ? 'p1' : u.project_id === pid2 ? 'p2' : '?', u.as_cover])))
// m1 is p1's cover AND in p1's gallery, and p2's cover (p2 was saved with the same cover, empty gallery) â†’ 3 uses
ok(usage.length === 3 && usage.filter(u => u.as_cover).length === 2 && usage.some(u => !u.as_cover && u.project_id === pid), 'media_usage reports every cover + gallery use')
await db.query(`insert into ai_generation_history (action, output) values ('seo', '{}')`); ok(true, 'can record AI history (user_id = auth.uid())')
await throws(() => db.query(`insert into ai_generation_history (action, user_id) values ('seo', $1)`, [USER]), /row-level security/, 'cannot forge AI history for another user')

console.log('Visibility of drafts and media')
await as('anon')
ok(await count('select count(*) n from portfolio_projects where id=$1', [pid]) === 0, 'anon cannot see the draft')
ok(await count('select count(*) n from portfolio_media') === 0, 'anon cannot see media of unpublished projects')
await as('authenticated', USER)
ok((await db.query('select * from media_usage($1)', [m1])).rows.length === 0, 'media_usage returns nothing to non-admins')

console.log('Publish â†’ unpublish')
await as('authenticated', ADMIN)
await db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ ...payload, id: pid, status: 'published' })])
const pub = await one('select status, published_at from portfolio_projects where id=$1', [pid])
ok(pub.status === 'published' && pub.published_at !== null, 'publishing stamps published_at')
await as('anon')
ok(await count('select count(*) n from portfolio_projects where id=$1', [pid]) === 1, 'anon now sees the published project')
ok(await count('select count(*) n from portfolio_media') === 2, 'anon now sees its cover + gallery media')
ok(await count('select count(*) n from portfolio_project_technologies where project_id=$1', [pid]) === 2, 'anon sees its technologies')
await as('authenticated', ADMIN)
await db.query(`update portfolio_projects set status='draft' where id=$1`, [pid])
await as('anon')
ok(await count('select count(*) n from portfolio_projects where id=$1', [pid]) === 0, 'unpublished project disappears for anon')
ok(await count('select count(*) n from portfolio_media') === 0, 'â€¦and so does its media')
await as('authenticated', ADMIN)
ok(await count('select count(*) n from portfolio_projects where id=$1', [pid]) === 1, 'data is kept for the admin')

console.log('Activity log (written by triggers)')
const acts = (await db.query(`select action from admin_activity_logs where entity_id=$1 order by id`, [pid])).rows.map(r => r.action)
ok(acts.includes('created') && acts.includes('published') && acts.includes('unpublished'), `project history: ${acts.join(' â†’ ')}`)
await db.query('delete from portfolio_projects where id=$1', [pid2])
ok(await count(`select count(*) n from admin_activity_logs where action='deleted' and entity_id=$1`, [pid2]) === 1, 'deletion logged')
ok(await count(`select count(*) n from admin_activity_logs where action='uploaded'`) === 2, 'media uploads logged')
await db.query('delete from portfolio_media where id=$1', [m1])
ok((await one('select cover_media_id from portfolio_projects where id=$1', [pid])).cover_media_id === null, 'deleting cover media clears the cover (no broken FK)')

// ---- December 2026: content types, current portfolio import, visitor requests, admin invites ----
console.log('Content types + portfolio import')
await as(null)
for (const f of ['20261130000000_portfolio_raydar_xena.sql', '20261210000000_content_types_and_requests.sql', '20261210000100_seed_current_portfolio.sql']) await db.exec(mig(f))
ok(true, 'December migrations applied')
await db.exec(mig('20261210000000_content_types_and_requests.sql')); await db.exec(mig('20261210000100_seed_current_portfolio.sql'))
ok(true, 'December migrations are re-runnable')
ok((await one(`select name from ecosystem_divisions where slug='agency'`)).name === 'TEKMEN Revolution Agency', 'official branch names')
ok(await count(`select count(*) n from portfolio_projects where entry_type='visual' and status='published'`) === 104, '104 Agency visuals imported')
ok(await count(`select count(*) n from portfolio_projects where entry_type='video' and video_url is not null`) === 16, '16 Agency videos imported')
ok(await count(`select count(*) n from portfolio_projects where entry_type='website'`) === 4, '4 Agency websites imported')
ok(await count(`select count(*) n from portfolio_projects p join ecosystem_divisions d on d.id=p.division_id where d.slug='innovation' and p.status='published' and p.entry_type='product'`) === 8, 'Innovation: 8 published products (the test project is a draft)')
ok(await count(`select count(*) n from portfolio_projects where entry_type='competition'`) === 3 && await count(`select count(*) n from portfolio_projects where entry_type='competition' and result is not null`) === 2, 'Team entries imported; a result only where the source states one')
ok((await one(`select c.slug from portfolio_projects p join portfolio_categories c on c.id=p.category_id where p.slug='visual-001'`)).slug === 'graphic-design', 'visuals get the Graphic Design category automatically')
ok((await one(`select project_type from portfolio_projects where slug='xena-ai'`)).project_type.startsWith('Web app live'), 'existing XENA AI row refreshed to the December texts')
ok(await count(`select count(*) n from portfolio_projects where slug in ('nooraxis','ycd-farmer-guide') and status='archived'`) === 2, 'archived projects stay archived')
ok(await count(`select count(*) n from admin_activity_logs where action='imported'`) === 1, 'import shows as one activity line')
await db.exec(`update portfolio_projects set title='Renamed by admin' where slug='visual-001'`)
await db.exec(mig('20261210000100_seed_current_portfolio.sql'))
ok((await one(`select title from portfolio_projects where slug='visual-001'`)).title === 'Renamed by admin', 're-running the import never overwrites admin edits')

await as('authenticated', ADMIN)
const team = (await one(`select id from ecosystem_divisions where slug='team'`)).id
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ title: 'Wrong', division_id: team, entry_type: 'visual' })]), /does not belong to the selected branch/, 'a visual cannot be saved in the Team branch')
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ title: 'Wrong result', division_id: team, entry_type: 'competition', result: 'champion' })]), /check constraint/, 'unknown competition result rejected')
const vid = (await one(`select save_portfolio_project($1::jsonb) id`, [JSON.stringify({ title: 'Promo spot', division_id: agency, entry_type: 'video', video_url: 'https://youtu.be/abc123', status: 'published' })])).id
const v = await one(`select p.entry_type, p.video_url, c.slug cat, p.result from portfolio_projects p left join portfolio_categories c on c.id=p.category_id where p.id=$1`, [vid])
ok(v.entry_type === 'video' && v.cat === 'video-editing' && v.result === null, 'video saved through the RPC, category set from its type')
await throws(() => db.query(`select save_portfolio_project($1::jsonb)`, [JSON.stringify({ id: vid, title: 'Promo spot', division_id: agency, entry_type: 'video', video_url: 'javascript:alert(1)' })]), /check constraint/, 'javascript: video URL rejected')
const comp = (await one(`select save_portfolio_project($1::jsonb) id`, [JSON.stringify({ title: 'Hackathon X', division_id: team, entry_type: 'competition', result: 'finalist', location: '  Buea  ' })])).id
const c2 = await one('select result, location from portfolio_projects where id=$1', [comp])
ok(c2.result === 'finalist' && c2.location === 'Buea', 'competition keeps its exact result; location trimmed')

console.log('Visitor requests')
await as('anon')
const ref = (await one(`select submit_request('consultation', $1::jsonb) r`, [JSON.stringify({ full_name: 'Amina Fon', email: 'Amina@Example.com', topic: 'Mobile applications', message: 'We need an app for our school.', preferred_date: new Date(Date.now() + 86400e3 * 3).toISOString().slice(0, 10), preferred_time: 'Morning (8:00–12:00)' })])).r
ok(/^REQ-[0-9A-F]{6}$/.test(ref), `consultation accepted → ${ref}`)
const tkm = (await one(`select submit_request('community', $1::jsonb) r`, [JSON.stringify({ full_name: 'Paul N.', phone: '+237 6 99 00 11 22', topic: 'AI / Data', level: 'Beginner', interests: ['AI', 'Web', ''], member_id: 'TKM-ABCDE' })])).r
ok(tkm === 'TKM-ABCDE', 'community request keeps the badge member ID as reference')
const tkm2 = (await one(`select submit_request('community', $1::jsonb) r`, [JSON.stringify({ full_name: 'Paul N.', phone: '+237699001122', member_id: 'TKM-ABCDE' })])).r
ok(tkm2 !== 'TKM-ABCDE' && tkm2.startsWith('TKM-'), 'a reused member ID gets a fresh reference')
await throws(() => db.query(`select submit_request('team', $1::jsonb)`, [JSON.stringify({ full_name: 'X', email: 'x@y.co' })]), /full name/, 'too-short name refused')
await throws(() => db.query(`select submit_request('team', $1::jsonb)`, [JSON.stringify({ full_name: 'No Contact' })]), /email address or a WhatsApp/, 'a contact is required')
await throws(() => db.query(`select submit_request('team', $1::jsonb)`, [JSON.stringify({ full_name: 'Bad Mail', email: 'not-an-email' })]), /valid email/, 'invalid email refused')
await throws(() => db.query(`select submit_request('hack', $1::jsonb)`, [JSON.stringify({ full_name: 'Eve', email: 'e@x.co' })]), /Unknown request type/, 'unknown request type refused')
await throws(() => db.query(`select submit_request('consultation', $1::jsonb)`, [JSON.stringify({ full_name: 'Past', email: 'p@x.co', preferred_date: '2020-01-01' })]), /preferred date/, 'past preferred date refused')
const bot = (await one(`select submit_request('team', $1::jsonb) r`, [JSON.stringify({ full_name: 'Spam Bot', email: 'bot@spam.co', company_website: 'http://spam' })])).r
ok(bot.startsWith('REQ-'), 'honeypot: the bot gets a reference…')
for (let i = 0; i < 5; i++) await db.query(`select submit_request('team', $1::jsonb)`, [JSON.stringify({ full_name: 'Flood', email: 'flood@x.co', topic: 'Web', message: 'hello' })])
await throws(() => db.query(`select submit_request('team', $1::jsonb)`, [JSON.stringify({ full_name: 'Flood', email: 'flood@x.co' })]), /several requests/, 'flood guard: 6th request in 10 minutes refused')
ok(await count('select count(*) n from inbound_requests') === 0, 'anon cannot read any request')
await throws(() => db.query(`insert into inbound_requests (kind, reference, full_name, email) values ('team','REQ-HACK00','Direct','d@x.co')`), /row-level security|permission denied/, 'anon cannot insert directly (RPC only)')
await as('authenticated', USER)
ok(await count('select count(*) n from inbound_requests') === 0, 'a non-admin user cannot read requests')
const upd2 = await db.query(`update inbound_requests set status='accepted'`); ok(upd2.affectedRows === 0, 'a non-admin user cannot update requests')
await as('authenticated', ADMIN)
ok(await count(`select count(*) n from inbound_requests where full_name='Spam Bot'`) === 0, '…but nothing was stored')
ok(await count('select count(*) n from inbound_requests') === 8, 'admin sees every stored request')
const req = await one(`select * from inbound_requests where reference=$1`, [ref])
ok(req.email === 'amina@example.com' && req.kind === 'consultation' && req.status === 'new' && req.preferred_time.startsWith('Morning'), 'request stored with normalised email and status new')
const comm = await one(`select details from inbound_requests where reference='TKM-ABCDE'`)
ok(comm.details.level === 'Beginner' && JSON.stringify(comm.details.interests) === '["AI","Web"]', 'community details kept (blank interests dropped)')
await db.query(`update inbound_requests set status='scheduled', scheduled_at=now() + interval '2 days', admin_notes='Call on WhatsApp' where reference=$1`, [ref])
ok((await one(`select status from inbound_requests where reference=$1`, [ref])).status === 'scheduled', 'admin can schedule a consultation')
await throws(() => db.query(`update inbound_requests set status='lost' where reference=$1`, [ref]), /check constraint/, 'invalid status refused')
ok(await count(`select count(*) n from admin_activity_logs where action='received' and entity_type='request'`) === 8, 'each stored request appears in the activity feed')
await db.query(`delete from inbound_requests where full_name='Flood'`); ok(await count(`select count(*) n from inbound_requests`) === 3, 'admin can delete requests')

console.log('Administrator invites')
await as(null)
const INVITED = '33333333-3333-3333-3333-333333333333', SQUATTER = '44444444-4444-4444-4444-444444444444'
await db.query(`insert into auth.users (id, email) values ($1, 'TechmenRevolution@gmail.com')`, [SQUATTER])
ok(await count('select count(*) n from admin_users where user_id=$1', [SQUATTER]) === 0, 'an UNCONFIRMED account with the invited email gets nothing')
await db.query(`delete from auth.users where id=$1`, [SQUATTER])
await db.query(`insert into auth.users (id, email, email_confirmed_at) values ($1, 'techmenrevolution@gmail.com', now())`, [INVITED])
ok(await count('select count(*) n from admin_users where user_id=$1', [INVITED]) === 1, 'the confirmed invited account becomes administrator')
await as('authenticated', USER)
ok(await count('select count(*) n from admin_invites') === 0, 'non-admins cannot read the invite list')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

