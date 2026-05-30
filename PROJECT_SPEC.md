# Books & Friends — Project Specification

**Version:** 0.2  
**Last updated:** 2026-05-24  
**Status:** v1 scope locked (see §12)

---

## 1. Executive Summary

**Books & Friends** is a community reading platform where members create shared **reading sessions** for a book, track chapter progress together, and discuss the book in a single threaded conversation with reactions.

| Attribute | Value |
|-----------|--------|
| **Name** | Books & Friends |
| **Backend** | Supabase (Auth, Postgres; Realtime deferred) |
| **Clients** | Web app, Mobile app (shared backend, consistent behavior) |
| **Audience** | Open registration — any user can sign up and participate |

---

## 2. Goals & Success Criteria

### 2.1 Primary goals

1. Let any user register and participate without admin approval.
2. Let a member start a reading session by defining book metadata and chapter structure.
3. Let other members discover, join, and log reading progress against chapters.
4. Provide one discussion thread per session with likes on posts (members only).

### 2.2 Success metrics (suggested)

| Metric | Target (post-launch, TBD) |
|--------|-------------------------|
| Session creation → first join | < 24 hours median |
| Weekly active members per session | ≥ 3 for “healthy” sessions |
| Progress updates per active member / week | ≥ 1 |
| Discussion messages per session / week | ≥ 5 |

### 2.3 Non-goals (v1)

- Private/direct messaging between users
- Multiple discussion threads per session (e.g. per-chapter threads)
- Paid subscriptions, ads, or marketplace features
- Official book catalog integration (Open Library, Google Books)
- Reading timer, highlights, or in-app e-reader
- **Spoiler warnings / progress-gated discussion**
- **Extra host permissions** (remove members, delete others’ posts, edit session after create)
- **Chapter list edits** after session creation
- **OAuth** (Google / Apple) — email/password only in v1
- **Supabase Realtime** — refresh / pull-to-refresh in v1
- **Markdown** in posts — plain text only in v1
- **Multi-emoji reactions** — likes only in v1
- **Moderation tooling** and **content length caps** — deferred
- `unlisted` visibility, session schedules, push notifications — later versions

---

## 3. Personas & User Roles

### 3.1 Personas

| Persona | Description |
|---------|-------------|
| **Host** | Creates a reading session (same permissions as any participant in v1) |
| **Participant** | Joins sessions, logs progress, reads and reacts in discussion |
| **Lurker** | Joins but rarely posts; may only update progress occasionally |

### 3.2 Roles & permissions (v1)

There are **no extra permissions for the session host** in v1. The creator is recorded as `host_id` for display only; once joined, host and participants have the same capabilities.

| Action | Guest (unsigned) | Signed-in member | Active session member |
|--------|------------------|------------------|------------------------|
| Register / sign in | — | ✓ | ✓ |
| Browse **public** sessions | ✓ | ✓ | ✓ |
| View **private** session | — | — | ✓ (via link after join) |
| Create session | — | ✓ | ✓ |
| Join session | — | ✓ | — (becomes member) |
| Leave session | — | — | ✓ |
| Update own progress | — | — | ✓ |
| Read discussion (public session) | ✓ | ✓ | ✓ |
| Read discussion (private session) | — | — | ✓ |
| Post / reply in discussion | — | — | ✓ |
| Like posts | — | — | ✓ |
| Edit session / chapters / others’ content | — | — | — |

**Member** = authenticated user with a profile. **Session member** = user with an active row in `session_members` (`left_at IS NULL`). **Host** = `host_id` on the session; not a separate permission tier in v1.

---

## 4. Core Features (Functional Requirements)

### 4.1 Authentication & profiles

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-1 | Users can register with email + password (Supabase Auth). | P0 |
| AUTH-2 | Users can sign in / sign out / reset password. | P0 |
| AUTH-3 | OAuth (Google, Apple) — **not in v1**; later version. | — |
| AUTH-4 | Profile: display name, avatar (optional), bio (optional). | P1 |
| AUTH-5 | Email verification before creating sessions — **deferred**. | — |

### 4.2 Reading sessions

A **reading session** is a group read of one book with a defined chapter list.

| ID | Requirement | Priority |
|----|-------------|----------|
| SES-1 | Member can create a session with: **title**, **author**, **chapters** (ordered list). | P0 |
| SES-2 | Chapter model: each chapter has `index` (1-based), `title` (optional), e.g. "Chapter 3 — The Trial". | P0 |
| SES-3 | Session has metadata: description (optional), cover image URL (optional), status (`upcoming` \| `active` \| `completed` \| `archived`). | P1 |
| SES-4 | Host chooses visibility at create: **`public`** (discoverable) or **`private`** (link + members only). | P0 |
| SES-5 | Session title, author, and chapters are **immutable after creation** in v1. | P0 |
| SES-6 | Host has **no special edit or moderation powers** in v1. | P0 |
| SES-7 | Session status, dates, pace — **deferred** to later version. | — |

**Chapter input UX (v1):**

- Manual entry: add N chapters with optional titles, or
- Simple text parse: "12" → 12 untitled chapters, or
- Paste list (one chapter per line)

### 4.3 Joining & membership

| ID | Requirement | Priority |
|----|-------------|----------|
| JOIN-0 | Creating a session **auto-joins** the creator as an active member. | P0 |
| JOIN-1 | Signed-in member can join **public** sessions from discover/browse; **private** sessions via shared link. | P0 |
| JOIN-2 | Participant list visible to session members; public session summary visible to guests. | P0 |
| JOIN-3 | User can leave a session (`left_at` soft leave); progress history retained. | P1 |
| JOIN-4 | Max participants cap — **deferred**. | — |
| JOIN-5 | Invite codes — **deferred**; private access via session URL + membership. | — |

### 4.4 Progress tracking

| ID | Requirement | Priority |
|----|-------------|----------|
| PROG-1 | Participant submits **last chapter finished** (`chapter_index`) and optional note. | P0 |
| PROG-2 | Progress is timestamped; **latest entry** is canonical “last finished chapter.” | P0 |
| PROG-3 | Progress update history stored (append-only rows). | P1 |
| PROG-4 | Session-level progress aggregates — **deferred**. | — |
| PROG-5 | Spoiler warnings / gating — **not in v1**. | — |

**Progress semantics (v1):** `chapter_index` = the **last chapter the member has finished reading** (1-based). UI copy must say “finished through chapter X,” not “currently reading.”

### 4.5 Discussion (single thread per session)

| ID | Requirement | Priority |
|----|-------------|----------|
| DISC-1 | Exactly **one** discussion thread per reading session. | P0 |
| DISC-2 | **Active session members only** (signed in + joined) can post top-level messages. | P0 |
| DISC-3 | **One level of replies:** top-level posts + direct replies; **no reply-to-reply** (`parent_id` only on root posts). | P0 |
| DISC-4 | Message body: **plain text only** (no Markdown in v1). | P0 |
| DISC-5 | Chapter tags on posts — **deferred**. | — |
| DISC-6 | Edit/delete own messages — **deferred** unless needed for MVP bugfix path. | — |
| DISC-7 | **No Realtime in v1**; clients refresh via pull-to-refresh / manual reload. | P0 |
| DISC-8 | Pagination or infinite scroll for long threads. | P0 |

### 4.6 Likes (reactions)

| ID | Requirement | Priority |
|----|-------------|----------|
| LIKE-1 | Active session members can **like** discussion posts (not progress entries). | P0 |
| LIKE-2 | **Like only** in v1 — no other emoji or reaction types. | P0 |
| LIKE-3 | One like per user per post; tap toggles like on/off. | P0 |
| LIKE-4 | Show **like count** per post; list of who liked — **deferred** (count only in v1). | P0 |

### 4.7 Discovery & home

| ID | Requirement | Priority |
|----|-------------|----------|
| HOME-1 | List user's active sessions (joined + hosted). | P0 |
| HOME-2 | Browse/discover public sessions (search by title/author). | P1 |
| HOME-3 | Notifications: new discussion activity, someone joined — **TBD** push/email. | P2 |

---

## 5. User Flows

### 5.1 Create and run a session (host)

```mermaid
sequenceDiagram
    participant Host
    participant App
    participant Supabase

    Host->>App: Sign up / Sign in
    App->>Supabase: Auth session
    Host->>App: Create session (title, author, chapters)
    App->>Supabase: Insert session + chapters
    Host->>App: Share link / wait for joins
    Participant->>App: Join session
    App->>Supabase: Insert membership
    loop Reading period
        Participant->>App: Update progress
        App->>Supabase: Upsert progress
        Participant->>App: Post / reply / like
        App->>Supabase: Insert message or like
    end
```

### 5.2 Join and participate

1. Discover session (search, link, or "My sessions").
2. View book info, chapter list, participant count.
3. Join → becomes participant.
4. Update progress after reading.
5. Read discussion; post, reply (one level), and like.

---

## 6. Data Model (Supabase / Postgres)

### 6.1 Entity relationship (logical)

```mermaid
erDiagram
    profiles ||--o{ reading_sessions : hosts
    profiles ||--o{ session_members : joins
    reading_sessions ||--|{ chapters : contains
    reading_sessions ||--|| discussions : has
  reading_sessions ||--o{ session_members : has
    session_members ||--o{ progress_entries : logs
    discussions ||--o{ discussion_posts : contains
    discussion_posts ||--o{ discussion_posts : replies_to
    discussion_posts ||--o{ post_likes : receives
    profiles ||--o{ discussion_posts : writes
    profiles ||--o{ post_likes : gives
```

### 6.2 Tables (proposed)

#### `profiles`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | FK → `auth.users.id` |
| `display_name` | text | Required |
| `avatar_url` | text | Optional |
| `bio` | text | Optional |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

#### `reading_sessions`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `host_id` | uuid FK → profiles | |
| `title` | text | Book title |
| `author` | text | |
| `description` | text | Optional |
| `cover_url` | text | Optional |
| `visibility` | enum | `public`, `private` (set at create by host) |
| `status` | enum | Optional later; v1 can treat all as active |
| `chapter_count` | int | Denormalized for queries |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

#### `chapters`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `session_id` | uuid FK | |
| `index` | int | Unique per session |
| `title` | text | Optional |
| `created_at` | timestamptz | |

#### `session_members`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `session_id` | uuid FK | |
| `user_id` | uuid FK → profiles | |
| `role` | enum | `participant` only in v1 (`host_id` on session for creator label) |
| `joined_at` | timestamptz | |
| `left_at` | timestamptz | Nullable — soft leave |

Unique: `(session_id, user_id)` where `left_at IS NULL`.

#### `progress_entries`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `session_id` | uuid FK | |
| `user_id` | uuid FK | |
| `chapter_index` | int | |
| `note` | text | Optional |
| `created_at` | timestamptz | |

**Current progress view:** latest row per `(session_id, user_id)` by `created_at`, or materialized `session_member_progress` updated on insert.

#### `discussions`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `session_id` | uuid FK | Unique |
| `created_at` | timestamptz | |

Created automatically when session is created.

#### `discussion_posts`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `discussion_id` | uuid FK | |
| `author_id` | uuid FK | |
| `parent_id` | uuid FK | Nullable — reply to **top-level only** (enforce via check / trigger) |
| `chapter_index` | int | **Not used in v1** |
| `body` | text | |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |
| `deleted_at` | timestamptz | Soft delete |

#### `post_likes`

| Column | Type | Notes |
|--------|------|-------|
| `post_id` | uuid FK | |
| `user_id` | uuid FK | |
| `created_at` | timestamptz | |

Primary key: `(post_id, user_id)`. Toggle like = insert / delete row.

### 6.3 Indexes (recommended)

- `reading_sessions (visibility, status, created_at DESC)`
- `reading_sessions` full-text on `title`, `author` (optional)
- `session_members (user_id)` where `left_at IS NULL`
- `progress_entries (session_id, user_id, created_at DESC)`
- `discussion_posts (discussion_id, created_at)`
- `post_likes (post_id)`

---

## 7. Supabase Architecture

### 7.1 Services used

| Service | Use |
|---------|-----|
| **Auth** | Email/password + JWT for clients (no OAuth in v1) |
| **Postgres** | Primary data store |
| **Row Level Security (RLS)** | Authorization at DB layer |
| **Realtime** | **Not in v1** — add in later version |
| **Edge Functions** | Optional later (aggregates, webhooks) |
| **Storage** | Optional: avatars, cover uploads |

### 7.2 RLS policy sketch

| Table | Policy summary |
|-------|----------------|
| `profiles` | Read: authenticated users; Update: own row only |
| `reading_sessions` | Read: `public` to all (incl. anon) OR `private` to members only; Insert: authenticated; **no Update in v1** |
| `chapters` | Read: same as session; Insert: at session create only (same transaction) |
| `session_members` | Read: members (+ public session member list policy as needed); Insert: self join; Update: self leave |
| `progress_entries` | Read: session members; Insert: own `user_id` + active membership |
| `discussion_posts` | Read: public session → all; private → members; Insert: active members only; `parent_id` must reference root post |
| `post_likes` | Read: same as posts; Insert/Delete: active members, own `user_id` |

All policies should verify membership via `session_members` with `left_at IS NULL`.

### 7.3 API access pattern

- **Clients:** `@supabase/supabase-js` with anon key + user JWT.
- **No custom REST server required for MVP** unless business logic exceeds RLS (then Edge Functions).
- **Migrations:** Supabase CLI in repo (`supabase/migrations`).

---

## 8. Web Application Specification

### 8.1 Platform

- Responsive web app (mobile-first layout).
- Target browsers: last 2 versions of Chrome, Safari, Firefox, Edge.

### 8.2 Stack (v1)

| Layer | Choice |
|-------|--------|
| Framework | **Vite + React** |
| UI | Tailwind + component library (e.g. shadcn/ui) |
| Data | TanStack Query + `@supabase/supabase-js` |
| Routing | React Router |
| Auth | Supabase Auth (email/password) |

### 8.3 Key screens

1. **Landing** — value prop, sign up / sign in
2. **Dashboard** — my sessions (hosted + joined)
3. **Discover** — browse public sessions (P1)
4. **Create session** — wizard: book info → chapters → visibility
5. **Session detail** — tabs: Overview | Progress | Discussion
6. **Discussion** — single thread, 1-level replies, plain text, likes
7. **Profile** — edit display name, avatar
8. **Settings** — account, sign out

### 8.4 Web-specific requirements

| ID | Requirement |
|----|-------------|
| WEB-1 | Deep links to session: `/sessions/:id` |
| WEB-2 | SEO for public session pages (optional) |
| WEB-3 | Accessible forms and discussion (WCAG 2.1 AA target) |

---

## 9. Mobile Application Specification

### 9.1 Platform

- **iOS** and **Android** via **React Native** (Expo recommended for tooling).
- Feature parity with web for P0 features.

### 9.2 Key screens

Mirror web: Auth stack → Main tabs (Home, Discover, Profile) → Session detail stack.

### 9.3 Mobile-specific requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| MOB-1 | Secure token storage (Expo SecureStore / Keychain) | P0 |
| MOB-2 | Pull-to-refresh on session and discussion | P0 |
| MOB-3 | Push notifications for replies and joins | P2 |
| MOB-4 | Share session link via OS share sheet | P1 |
| MOB-5 | Offline: view cached session; queue progress post — **TBD** | P3 |

### 9.4 Shared client logic

- Extract **types**, **validation** (e.g. Zod schemas), and **Supabase query helpers** into a shared package (`packages/core`) consumed by web and mobile.

---

## 10. Non-Functional Requirements

### 10.1 Security

- Enforce RLS on all tables; never trust client-only checks.
- Rate limit auth and post creation (Supabase hooks or Edge Function).
- Discussion is plain text in v1 — escape on render if using rich components later.
- CSP on web; certificate pinning optional on mobile.

### 10.2 Performance

- Discussion load: initial 50 posts, paginate older.
- Session list: paginated, 20 per page.
- Clients refetch discussion on focus / pull-to-refresh (no Realtime in v1).

### 10.3 Privacy & compliance

- Privacy policy and Terms of Service required before public launch.
- GDPR: export/delete account — **TBD** priority.
- Minimum age 13+ or 16+ — **TBD**.

### 10.4 Observability

- Error tracking: Sentry (web + mobile).
- Analytics: PostHog or Plausible (privacy-friendly) — **TBD**.

---

## 11. Release Phases

### Phase 0 — Foundation (2–3 weeks)

- Supabase project, schema migrations, RLS
- Auth (email/password)
- Shared types package

### Phase 1 — MVP (4–6 weeks)

- Public / private sessions (visibility at create)
- Guest browse of public sessions
- Create session (title, author, chapters — immutable)
- Join, leave, progress (“last chapter finished”)
- Discussion: plain text, 1-level replies, likes
- Web (Vite + React) + Mobile (React Native) on shared Supabase

### Phase 2 — Later version

- OAuth (Google / Apple)
- Supabase Realtime for discussion
- Markdown posts, spoiler handling
- Multi-emoji reactions, chapter tags on posts
- Host moderation, chapter edits, content limits
- Push notifications, session status / scheduling
- Discover search enhancements

---

## 12. v1 Locked Decisions

| # | Topic | Decision |
|---|--------|----------|
| 1 | Session visibility | Host chooses **`public`** or **`private`** at creation (no `unlisted`). |
| 2 | Guest access | **Yes** — guests can browse **public** sessions without signing in. |
| 3 | Discussion shape | Top-level posts + **replies one level deep** only (no nested threads). |
| 4 | Progress | **`last chapter finished`** (1-based index). |
| 5 | Spoilers | **Not in v1.** |
| 6 | Who can post / like | **Signed-in active session members** only (must join session). |
| 7 | Reactions | **Like only** (toggle); like count shown per post. |
| 8 | Host powers | **None beyond any member** in v1; `host_id` is attribution only. |
| 9 | Chapter edits | **Not in v1** — chapters fixed at session create. |
| 12 | Web stack | **Vite + React** |
| 13 | Mobile stack | **React Native** |
| 14 | OAuth | **No** in v1 |
| 15 | Realtime | **No** in v1 — refresh / pull-to-refresh |
| 16 | Post format | **Plain text** only in v1 |

### Deferred (not in v1 spec)

| Topic | Notes |
|--------|--------|
| Moderation (report, admin) | Add in a later version |
| Content limits (lengths, max chapters) | Add in a later version |
| Monetization, branding, i18n | Open when planning launch |

---

## 13. Acceptance Criteria (MVP)

- [ ] New user can register, sign in, and create a profile with display name.
- [ ] User can create a reading session with title, author, and at least 1 chapter.
- [ ] Another user can join that session.
- [ ] Both users can update their chapter progress; others in the session can see it.
- [ ] Guests can browse public sessions without signing in.
- [ ] Host can set session to public or private at creation.
- [ ] Active members can post top-level messages and one-level replies (plain text).
- [ ] Active members can toggle a like on a post; like count updates after refresh.
- [ ] Progress reflects **last chapter finished**, not “currently reading.”
- [ ] Anonymous / non-members cannot read private session data (RLS verified).
- [ ] Host has no extra UI to edit session, chapters, or others’ posts in v1.
- [ ] Web and mobile both perform the above flows against the same Supabase project.

---

## 14. Appendix: Example API Shapes

### Create session (client → Supabase)

```typescript
// Pseudo-request via supabase-js
const { data: session } = await supabase
  .from('reading_sessions')
  .insert({
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    visibility: 'public',
    status: 'active',
  })
  .select()
  .single();

await supabase.from('chapters').insert(
  Array.from({ length: 9 }, (_, i) => ({
    session_id: session.id,
    index: i + 1,
    title: `Chapter ${i + 1}`,
  }))
);
```

### Update progress

```typescript
await supabase.from('progress_entries').insert({
  session_id,
  user_id: user.id,
  chapter_index: 5,
  note: 'Caught up!',
});
```

---

## 15. Document History

| Version | Date | Changes |
|---------|------|---------|
| 0.1 | 2026-05-24 | Initial draft from product outline |
| 0.2 | 2026-05-24 | Locked v1 scope from product Q&A |
