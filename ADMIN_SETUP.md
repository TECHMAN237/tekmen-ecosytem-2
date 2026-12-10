# TEKMEN Ecosystem CMS — Setup & User Guide

The admin dashboard lives at **`/admin`** (for example `https://your-domain.com/admin`, or `http://localhost:3000/admin` locally).
It manages the portfolio for all four pillars (Agency, Innovation Solutions, Team, Community). Published projects appear on
`/portfolio`, `/portfolio/<division>`, `/portfolio/project/<slug>`, on the homepage gallery, and in a live section on the
Agency (`/sites/agency/portfolio`) and Innovation (`/sites/innovation/work`) sites.

---

## 1. One-time setup (≈15 minutes)

### 1.1 Create the Supabase project
1. Go to <https://supabase.com> → **New project**. Pick a region close to Cameroon (e.g. Frankfurt / `eu-central-1`).
2. When it's ready, open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`
   *(Do **not** copy the `service_role` key anywhere. The app does not need it.)*

### 1.2 Create the database
In Supabase, open **SQL Editor → New query** and run these files in order (paste the whole content, press **Run**):
1. `supabase/migrations/20261116000000_portfolio_cms.sql`: tables, security policies, storage bucket, triggers.
2. `supabase/migrations/20261116000100_seed_existing_projects.sql`: imports the 5 original Innovation projects.
3. `supabase/migrations/20261130000000_portfolio_raydar_xena.sql`: RAYDAR + XENA AI update.
4. `supabase/migrations/20261210000000_content_types_and_requests.sql`: official branch names, **content types** (visual, video,
   website, project, competition, activity), the **requests** inbox (Team / Community / consultation forms) and administrator invites.
5. `supabase/migrations/20261210000100_seed_current_portfolio.sql`: imports the portfolio that is public today (104 Agency visuals,
   16 Agency videos, Agency websites, Innovation projects, verified Team entries). It runs only once, so it never overwrites your edits.

All scripts are safe to run again. (With the Supabase CLI: `supabase link` then `supabase db push`.)
`npm run test:db` runs all of them in an embedded Postgres and checks every security rule.

### 1.3 Create the first administrator (no default password exists)
1. **Authentication → Users → Add user → Create new user.** Enter the email and a strong password; tick **Auto Confirm User**.
2. If the email is in `public.admin_invites` (migration 4 invites `techmenrevolution@gmail.com`), the account becomes administrator
   **automatically** as soon as it exists with a confirmed email. Otherwise grant it in **SQL Editor** (replace the email):
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'you@example.com';
   ```
   To invite another email instead: `insert into public.admin_invites (email) values ('name@example.com');`
   Keep **Confirm email** turned on (Authentication → Sign In / Providers → Email): an invite only works for a confirmed address.
3. **Authentication → Sign In / Providers → Email:** turn **off** "Allow new users to sign up". (Even if someone signs up, they can't
   do anything without an `admin_users` row, but there's no reason to allow it.)
4. **Authentication → URL Configuration:** set **Site URL** to your domain and add these **Redirect URLs** so "Forgot password" links work:
   `https://your-domain.com/admin` and `http://localhost:3000/admin`.

To add another administrator later: create the user (step 1) and run the `insert` (step 2) with their email.
To remove one: `delete from public.admin_users where email = 'them@example.com';`

### 1.4 Environment variables
Copy `.env.example` to `.env.local` for local work. On Vercel, add the same names under **Project → Settings → Environment Variables**, then redeploy.

| Variable | Required | Where it's used | Notes |
|---|---|---|---|
| `VITE_SUPABASE_URL` | No* | browser + server | Public value. *The production project's URL is built in (`src/lib/portfolio.ts`, `api/_lib/auth.ts`); set it only to use another project. |
| `VITE_SUPABASE_ANON_KEY` | No* | browser + server | Public value; Row Level Security protects the data. *Built in like the URL. |
| `ANTHROPIC_API_KEY` | For AI writing | server only | Get one at <https://console.anthropic.com>. Never exposed to the browser. |
| `AI_MODEL` | No | server | Default `claude-opus-5-5`. |
| `AI_EFFORT` | No | server | `low` / `medium` / `high`. Default: per action (`low` for small edits, `medium` for full drafts). |
| `IMAGE_PROVIDER`, `OPENAI_API_KEY`, `IMAGE_MODEL` | No | server only | AI cover images. Set `IMAGE_PROVIDER=openai`. Without them the button explains it's not configured; uploads work normally. |
| `SCREENSHOT_URL_TEMPLATE` | No | server only | Any screenshot API returning an image, with `{url}` as placeholder. Without it, the site's Open Graph image (or your upload) is used, and no screenshot is ever faked. |
| `VITE_MAX_VIDEO_MB` | No | browser | Default 50. Keep it ≤ the bucket limit (50 MB on the Supabase Free plan). |

`SUPABASE_URL` / `SUPABASE_ANON_KEY` (without `VITE_`) may be used instead on the server; otherwise the `VITE_` values are reused.

> **Important:** the overlay script for the Agency/Innovation sites is built from these variables. `npm run build` rebuilds it
> automatically. If you build locally and commit `public/overlay/tekmen-overlay.js`, build it *with* the variables set.

### 1.5 Run / deploy
```bash
npm install
npm run dev          # http://localhost:3000, including /admin and the /api functions
npm run build        # production build (overlay + typecheck + Vite)
```
On **Vercel**: framework preset *Vite*, build command `npm run build`, output `dist`. The files in `/api` deploy automatically as
serverless functions; `vercel.json` sets their timeouts and keeps `/api` out of the SPA rewrites.

---

## 2. How sign-in works
- `/admin` redirects to `/admin/login` when you're not signed in. Sign in with the email/password created in step 1.3.
- Supabase Auth issues a session that refreshes automatically; it's stored in this browser only.
- After sign-in the app checks `is_admin()` in the database. Accounts not listed in `admin_users` see "No administrator access".
- **Every** write is checked by the database (Row Level Security) and every `/api` call re-verifies your admin status server-side,
  so hiding a button is never the only protection.
- **Forgot password** on the login page emails a reset link; the link opens a "Choose a new password" screen.
- **Account Settings** lets you change your password and sign out on this device or everywhere.

---

## 3. Everyday use

### What each branch publishes (the dashboard only asks for what each kind needs)
| Branch | Kind | What you give |
|---|---|---|
| TEKMEN Revolution Agency | **Visual** (Graphic Design tab) | Just the image(s). Drop many at once on *Agency → Graphic design*: each file becomes its own entry. Format and client are optional. |
| | **Video** (Video Editing tab) | A YouTube / Vimeo link (format and thumbnail are detected) or an MP4/WEBM file, and a title. |
| | **Website** (Tech & Web tab) | The address (*Fill in from the site* reads name, description, icon), a screenshot, two lines, the status. |
| TEKMEN Innovation Solutions | **Project** | The full case study (multi-step editor below, with AI help). |
| TEKMEN Revolution Team | **Competition** | Name, type, the **exact result** (submitted / participated / selected / finalist / prize / winner), date, place, what was presented, photos. |
| TEKMEN Revolution Community | **Activity** | Title, type, date, place, description, photos. |

Use **+ Add** (top bar) or the buttons on each branch page. Visuals, videos, websites, competitions and activities open in a side panel,
so you never leave the list. On the public site, `/portfolio/agency` shows the same three tabs as the Agency site.

### Requests inbox (Team, Community, consultations)
The *Join the Team*, *Join the Community* and *Book a free consultation* forms now offer two buttons: **send directly to TEKMEN**
(stored in the database) or **send via WhatsApp** (as before). Direct requests arrive in **Requests**, with a badge in the sidebar:
- reply in one click on WhatsApp (message pre-written with the reference) or by email;
- move each request through its steps (new → contacted → scheduled/accepted → done, or declined/archived);
- for consultations, record the confirmed appointment; keep internal notes; export to CSV.
Visitors can only *send* requests: the database validates them, ignores bots and limits floods; only administrators can read them.

### Add a new project
1. Click **+ Add New Project** (top bar or any portfolio page). From a division page the division is preselected.
2. Work through the five steps in any order; nothing is lost when you switch steps:
   1. **Project Information:** division, category, title, descriptions, problem/solution, key features, technologies, client, date, featured flag, display order.
   2. **Media & Visuals:** upload images/videos (see below), choose the cover.
   3. **Links & Resources:** website URL + preview, demo URL, GitHub URL.
   4. **AI Enhancement:** describe the project (typing or voice), generate or improve content, SEO fields.
   5. **Preview & Publish:** see the card and project page, and check the publication checklist.
3. Press **Save Draft** (private) or **Publish** (live immediately). Only the title and division are required for a draft; a short description is also required to publish.

**Quick add:** *Quick add* (dashboard, portfolio pages, or the editor header) shows a single form with division, category, title, short description and an image. That's enough for a poster or flyer.

### Upload images and videos
- Drag files onto the drop zone, or click **browse**. You can drop several at once.
- Formats: **JPG, PNG, WEBP** (up to 15 MB; very large images are resized to 2400 px and converted to WebP automatically) and **MP4, WEBM** (up to 50 MB by default).
- Each file shows a progress bar; failed uploads can be retried; queued uploads can be cancelled.
- The first image becomes the **cover** automatically. Click the ★ on any image to make it the cover.
- Reorder by dragging tiles (or the ← → arrows on touch screens). **⟳** replaces a file everywhere it's used; **ⓘ** edits alt text; 🗑 detaches it from the project (the file stays in the Media Library).
- **Choose from Media Library** reuses files you already uploaded. **Add video link** accepts YouTube/Vimeo links (embedded on the project page).
- **Generate cover with AI** (if configured) creates an abstract, on-brand illustration: no text, no logos, never a fake app screenshot. You can **Accept**, **Regenerate** or **Reject** it.

### Generate descriptions with AI
In **AI Enhancement**:
- Write a few sentences about the project and press **Generate full draft**. You get a title, short and full description, problem, solution, features, technologies, division/category and SEO text.
- Every suggestion appears next to your current text with a checkbox. Fields that already contain your text are **unticked by default**. Edit any suggestion, then **Apply selected**.
- The AI uses only the facts you give it. It lists the missing information as questions instead of inventing clients, numbers or technologies. Technologies are only included if you named them.
- Single actions: **Generate Title** (3 options), **Improve Description**, **Generate Short Description**, **Generate Full Description**, **Generate SEO Content**, **Suggest Categories**, **Analyze Project** (an editor's review), **Rewrite Professionally** (choose the field). Each can be edited, regenerated or dismissed.
- AI content is never published automatically. It only changes the form; you still press Save or Publish.

### Voice-to-project
- In the editor's **AI Enhancement** step, or on **AI Content Assistant** in the sidebar, press **Describe by voice**, allow the microphone, and talk. Choose English or Français first. Press **Stop recording** when done.
- The transcript appears in the text box (you can correct it), then **Generate full draft** / **Prepare project** fills the form.
- On the AI Content Assistant page, **Apply selected** opens the editor with everything filled in, ready for images and publishing.
- Voice uses the browser's built-in speech recognition (**Chrome, Edge, Safari**; not Firefox). In Chrome, audio is processed by Google's speech service. TEKMEN stores only the text you submit.

### Add a website URL and generate the preview
1. In **Links & Resources**, paste the URL (with or without `https://`) and press **Generate preview**.
2. The server reads the public page and shows, under **Extracted from the website**, its title, description, favicon and Open Graph image. These come straight from the site.
3. **Use preview image as cover** copies that image into your storage (so it never breaks if the site changes). **Capture screenshot** works only if a screenshot service is configured.
4. The **preview card text** is editable before publishing.
5. **Analyze website with AI** proposes title/descriptions/features, and lists the exact quote from the site behind each factual claim.
6. Sites that block bots, time out, or render everything with JavaScript show a clear message; you can always fill in the details and upload an image yourself.

### Publish and unpublish
- **Publish** (editor) or the 👁 icon (project lists) makes a project live. It appears in its division's portfolio and category filter, on the "All" portfolio, and, if *Featured*, first on the homepage.
- **Unpublish** hides it immediately. Nothing is deleted; it returns to *Draft*.
- When editing a live project, the main button reads **Update live project**.

### Edit or delete a project
- Open it from **Portfolio Manager**, a division page, the dashboard, a notification, or search (top bar).
- Lists support search, status filter, sorting and pagination. Row icons: edit, publish/unpublish, feature, view live, delete.
- **Delete** asks for confirmation and is permanent. Its media stays in the Media Library. Prefer *Unpublish* to hide something temporarily.

### Media Library
Grid/list views, search, filters (type, source, project), details (size, dimensions, upload date), copy URL, alt text, replace, delete.
Before deleting, the library shows where the file is used; if it's used by **published** content you must confirm explicitly.

### Website Settings
- **Categories** per division: add, rename, reorder, hide, or delete. These are the filter buttons on the public portfolio.
- **Integrations:** shows which optional features (AI, AI images, screenshots) are configured.

---

## 4. Testing
```bash
npm test             # API + client unit/integration tests (SSRF guard, metadata extraction, auth gate, AI request shape…)
npm run test:db      # runs the real SQL migrations in an embedded Postgres and checks every RLS rule
npm run typecheck
# Optional, hits real websites:  PowerShell: $env:LIVE_NETWORK='1'; npx vitest run tests/network.live.test.ts
```

---

## 5. Good to know (limits)
- **Compiled sister sites.** The Agency and Innovation sites in `public/sites/` are pre-built copies; their original source isn't in this
  repository. Their own hardcoded portfolio stays as it was. New projects you publish appear in a **"Latest from…" section injected above
  their footer**, and in full on the hub's `/portfolio` pages. The 5 imported Innovation projects are marked as "legacy" so they aren't shown
  twice there; edits to them appear on the hub but not inside the compiled Innovation site until that site is rebuilt from its source.
  To make those sites fully dynamic, change their source to fetch from the same Supabase tables (`fetchPublishedProjects` in `src/lib/portfolio.ts` is a ready example).
- **Media visibility.** The storage bucket is public-read so the website can display files by URL. Files use random names and can't be
  listed, but anyone holding an exact file URL can open it, even before publication. Project data itself (drafts, text) is never public.
- **Supabase Free plan:** 50 MB per file, 1 GB storage; inactive projects are paused after a week without traffic (reopen from the dashboard).
- **Other content types** (team members, community domains, testimonials) are still edited in `src/data/`. Team and Community *projects*
  (hackathons, competitions, events, initiatives) are managed in the dashboard, and the schema is ready to grow to the rest.
- Without `ANTHROPIC_API_KEY`, everything works except the AI buttons, which explain what's missing.
