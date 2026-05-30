# Sample / bulk test data

Load realistic demo data into your Supabase project for end-to-end testing.

Profile photos: upload via **Profile** page after running the avatar storage migration (`supabase/migrations/20260530300000_avatar_storage.sql`).

## How to load

1. Open [SQL Editor → New query](https://supabase.com/dashboard/project/fxjnbqsurmbijynfswmg/sql/new).
2. Copy the entire file **`supabase/seed.sql`** from this repo.
3. Click **Run** (confirm the destructive warning — it only deletes `@bookclub.test` users).
4. You should see `Seed complete` with counts at the bottom.

Safe to **re-run** anytime; it refreshes seed users and their data. Your real account (e.g. `admin1@gmail.com`) is **not** removed.

---

## Test accounts

| Email | Password | Display name |
|-------|----------|--------------|
| `alice@bookclub.test` | `password123` | Alice Chen |
| `bob@bookclub.test` | `password123` | Bob Martinez |
| `cara@bookclub.test` | `password123` | Cara Williams |
| `dev@bookclub.test` | `password123` | Dev Kumar |
| `erin@bookclub.test` | `password123` | Erin O'Brien |

Sign in at http://localhost:5173/auth with any of these.

---

## What gets created

| Data | Count | Notes |
|------|-------|--------|
| Users | 5 | Auth + profiles with bios |
| Reading sessions | 5 | 4 public, 1 private |
| Chapters | 45 | Per book |
| Memberships | ~19 | Hosts + extra readers |
| Progress entries | 19 | Mixed chapter progress |
| Discussion posts | 8 | Top-level + replies |
| Likes | 10 | On various posts |

### Sessions

| Book | Visibility | Host | Session URL path |
|------|------------|------|------------------|
| The Great Gatsby | Public | Alice | `/sessions/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa` |
| To Kill a Mockingbird | Public | Bob | `/sessions/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb` |
| Atomic Habits | **Private** | Cara | `/sessions/cccccccc-cccc-cccc-cccc-cccccccccccc` |
| The Glass Palace | Public | Dev | `/sessions/dddddddd-dddd-dddd-dddd-dddddddddddd` |
| 1984 | Public | Erin | `/sessions/eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee` |

---

## Suggested test flows

1. **Guest** — Sign out → Home → see 4 public sessions → open Gatsby → read discussion, no post button.
2. **Member** — Sign in as `bob@bookclub.test` → join 1984 → update progress → post + like.
3. **Private** — Sign in as `cara@bookclub.test` → open Atomic Habits → Copy link → sign in as Alice in another browser → join via URL.
4. **Search** — Home → search `glass` → finds Glass Palace.
5. **Host** — Sign in as `alice@bookclub.test` → My sessions includes Gatsby.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `relation "profiles" does not exist` | Run main migrations first |
| `duplicate key` on users | Re-run full `seed.sql` (it deletes old seed users first) |
| Cannot sign in | Password is exactly `password123`; email must match table above |
| No email for seed users | Not needed — emails are pre-confirmed in seed |

---

## Remove seed data only

```sql
DELETE FROM auth.users WHERE email LIKE '%@bookclub.test';
```

This cascades to profiles, sessions they host, and related rows.
