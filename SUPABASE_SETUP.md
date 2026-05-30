# Supabase setup — Books & Friends

**Project ref:** `fxjnbqsurmbijynfswmg`  
**API URL:** `https://fxjnbqsurmbijynfswmg.supabase.co`

Local env lives in `apps/web/.env` (gitignored). Copy from `.env.example` if needed.

---

## What is already done in this repo

| Item | Location |
|------|----------|
| Supabase client | `packages/core/src/supabase.ts` |
| Web app wiring | `apps/web/src/lib/supabase.ts` |
| Database migration (schema + RLS) | `supabase/migrations/20260524000000_initial_schema.sql` |
| CLI config | `supabase/config.toml` |

---

## What you must do in Supabase (one-time)

### 1. Apply the database migration

The app needs tables, triggers, and RLS policies. Choose **one** method:

#### Option A — SQL Editor (fastest, no CLI)

1. Open [SQL Editor](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/sql/new).
2. Open `supabase/migrations/20260524000000_initial_schema.sql` in this repo.
3. Copy the **entire file** and paste into the editor.
4. Click **Run**.
5. Confirm under [Table Editor](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/editor) you see:  
   `profiles`, `reading_sessions`, `chapters`, `session_members`, `progress_entries`, `discussions`, `discussion_posts`, `post_likes`.

#### Option B — Supabase CLI

```bash
# Install CLI (macOS)
brew install supabase/tap/supabase

# Log in
supabase login

# From repo root — link and push
cd /Users/yannaingoo/Bookclub
supabase link --project-ref fxjnbqsurmbijynfswmg
supabase db push
```

You will be prompted for your database password (Dashboard → **Project Settings** → **Database**).

---

### 2. Enable Email auth

1. [Authentication → Providers](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/auth/providers)
2. Ensure **Email** is **enabled**.
3. For local development, you can disable **Confirm email** under [Email settings](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/auth/providers) so sign-up works immediately.

---

### 3. Configure URL redirects (for web + future mobile)

1. [Authentication → URL Configuration](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/auth/url-configuration)
2. Set **Site URL** to `http://localhost:5173`
3. Add **Redirect URLs**:
   - `http://localhost:5173`
   - `http://localhost:5173/**`

When you deploy, add your production URL here too.

---

### 4. Verify API keys (optional)

1. [Project Settings → API](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/settings/api)
2. Confirm **Project URL** matches `https://fxjnbqsurmbijynfswmg.supabase.co`
3. Confirm your **Publishable** key matches `VITE_SUPABASE_PUBLISHABLE_KEY` in `apps/web/.env`

Do **not** put the **Secret** key (`sb_secret_...`) in the web or mobile app. Server-only.

---

## Load sample test data (optional)

See **`SEED_DATA.md`** — run **`supabase/seed.sql`** in the SQL Editor for 5 test users, 5 book sessions, progress, posts, and likes.  
All test passwords: `password123`.

---

## Profile photos (Storage)

Run once in [SQL Editor](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/sql/new):

`supabase/migrations/20260530300000_avatar_storage.sql`

This creates a public **`avatars`** bucket. Anyone can **view** photos; only the signed-in user can upload to their own folder (`{user_id}/avatar.jpg`).

After running the migration, users upload photos on **Profile** (JPEG, PNG, WebP, GIF — max 2 MB). Photos appear in the nav, session cards, member lists, and discussions.

---

## Run the web app locally

```bash
cd /Users/yannaingoo/Bookclub
npm install
npm run dev
```

Open http://localhost:5173 — you should see **Status: ready** and “Database schema is ready” after the migration.

---

## Security notes

- The **publishable** key is safe in client apps; access is limited by **RLS**.
- Never commit `apps/web/.env` or secret keys to git.
- You shared the publishable key in chat; rotate it in the dashboard if this repo will be public.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `relation "profiles" does not exist` | Run migration (step 1) |
| `Invalid API key` | Re-copy publishable key from dashboard into `apps/web/.env` |
| Auth sign-up fails | Enable Email provider; check redirect URLs |
| RLS error creating session | Run `supabase/migrations/20260530100000_fix_session_create_rls.sql` in SQL Editor |
| Guests cannot see progress on public sessions | Run `supabase/migrations/20260530200000_progress_read_for_session_viewers.sql` |
| Profile photo upload fails | Run `supabase/migrations/20260530300000_avatar_storage.sql` in SQL Editor |
| RLS errors when inserting | User must be signed in; session host auto-joins on create |
