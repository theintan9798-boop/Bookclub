-- =============================================================================
-- Books & Friends — sample / bulk seed data
-- =============================================================================
-- Run in Supabase SQL Editor AFTER all migrations.
-- Safe to re-run: removes previous @bookclub.test users first (cascade).
--
-- Test password for every seed account: password123
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

BEGIN;

-- ---------------------------------------------------------------------------
-- Remove previous seed data (keeps your real accounts, e.g. admin1@gmail.com)
-- ---------------------------------------------------------------------------
DELETE FROM auth.users
WHERE email LIKE '%@bookclub.test';

-- ---------------------------------------------------------------------------
-- Fixed UUIDs (predictable for debugging)
-- ---------------------------------------------------------------------------
-- Users
--   Alice  11111111-1111-1111-1111-111111111111  alice@bookclub.test
--   Bob    22222222-2222-2222-2222-222222222222  bob@bookclub.test
--   Cara   33333333-3333-3333-3333-333333333333  cara@bookclub.test
--   Dev    44444444-4444-4444-4444-444444444444  dev@bookclub.test
--   Erin   55555555-5555-5555-5555-555555555555  erin@bookclub.test
-- Sessions
--   s1 Gatsby     aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa  public
--   s2 Mockingbird bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb  public
--   s3 Atomic      cccccccc-cccc-cccc-cccc-cccccccccccc  private
--   s4 Glass       dddddddd-dddd-dddd-dddd-dddddddddddd  public
--   s5 1984        eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee  public

-- ---------------------------------------------------------------------------
-- Auth users (password: password123)
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'alice@bookclub.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Alice Chen"}'::jsonb,
    now() - interval '30 days',
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'bob@bookclub.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Bob Martinez"}'::jsonb,
    now() - interval '25 days',
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-3333-3333-333333333333',
    'authenticated',
    'authenticated',
    'cara@bookclub.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Cara Williams"}'::jsonb,
    now() - interval '20 days',
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '44444444-4444-4444-4444-444444444444',
    'authenticated',
    'authenticated',
    'dev@bookclub.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Dev Kumar"}'::jsonb,
    now() - interval '15 days',
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '55555555-5555-5555-5555-555555555555',
    'authenticated',
    'authenticated',
    'erin@bookclub.test',
    crypt('password123', gen_salt('bf')),
    now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Erin O''Brien"}'::jsonb,
    now() - interval '10 days',
    now()
  );

INSERT INTO auth.identities (
  id,
  user_id,
  provider_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES
  (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '{"sub":"11111111-1111-1111-1111-111111111111","email":"alice@bookclub.test"}'::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', '{"sub":"22222222-2222-2222-2222-222222222222","email":"bob@bookclub.test"}'::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333', '{"sub":"33333333-3333-3333-3333-333333333333","email":"cara@bookclub.test"}'::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '44444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', '{"sub":"44444444-4444-4444-4444-444444444444","email":"dev@bookclub.test"}'::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '55555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555', '{"sub":"55555555-5555-5555-5555-555555555555","email":"erin@bookclub.test"}'::jsonb, 'email', now(), now(), now());

-- Profiles (trigger may have created rows; enrich bios)
INSERT INTO public.profiles (id, display_name, bio)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Alice Chen', 'Loves classics and Sunday book club.'),
  ('22222222-2222-2222-2222-222222222222', 'Bob Martinez', 'Usually reads sci-fi and history.'),
  ('33333333-3333-3333-3333-333333333333', 'Cara Williams', 'Slow reader, steady progress.'),
  ('44444444-4444-4444-4444-444444444444', 'Dev Kumar', 'Hosts Myanmar literature sessions.'),
  ('55555555-5555-5555-5555-555555555555', 'Erin O''Brien', 'Night owl reader.')
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  bio = EXCLUDED.bio,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- Reading sessions (trigger creates discussion + host membership per row)
-- ---------------------------------------------------------------------------
INSERT INTO public.reading_sessions (id, host_id, title, author, description, visibility, chapter_count, created_at)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'The Great Gatsby',
    'F. Scott Fitzgerald',
    'Summer read — discuss themes of wealth and the American Dream.',
    'public',
    9,
    now() - interval '14 days'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '22222222-2222-2222-2222-222222222222',
    'To Kill a Mockingbird',
    'Harper Lee',
    'Community read for Black History Month.',
    'public',
    12,
    now() - interval '10 days'
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '33333333-3333-3333-3333-333333333333',
    'Atomic Habits',
    'James Clear',
    'Private accountability group — invite link only.',
    'private',
    10,
    now() - interval '7 days'
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '44444444-4444-4444-4444-444444444444',
    'The Glass Palace',
    'Amitav Ghosh',
    'Tracing families across Burma, India, and Malaya.',
    'public',
    8,
    now() - interval '5 days'
  ),
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    '55555555-5555-5555-5555-555555555555',
    '1984',
    'George Orwell',
    'Dystopia club — no spoilers past agreed chapters.',
    'public',
    6,
    now() - interval '3 days'
  );

-- Chapters
INSERT INTO public.chapters (session_id, index, title) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'Chapter 1'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2, 'Chapter 2'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 3, 'Chapter 3'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 4, 'Chapter 4'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 5, 'Chapter 5'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 6, 'Chapter 6'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 7, 'Chapter 7'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 8, 'Chapter 8'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 9, 'Chapter 9'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1, 'Part 1 — Chapter 1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, 'Part 1 — Chapter 2'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 3, 'Part 1 — Chapter 3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 4, 'Part 1 — Chapter 4'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 5, 'Part 1 — Chapter 5'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 6, 'Part 1 — Chapter 6'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 7, 'Part 1 — Chapter 7'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 8, 'Part 1 — Chapter 8'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 9, 'Part 1 — Chapter 9'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 10, 'Part 1 — Chapter 10'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 11, 'Part 1 — Chapter 11'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 12, 'Part 2'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 1, 'The Fundamentals'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 2, 'How Habits Work'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 3, 'The 1% Rule'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 4, 'Habit Stacking'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 5, 'Environment Design'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 6, 'Make It Attractive'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 7, 'Make It Easy'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 8, 'Make It Satisfying'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 9, 'Advanced Tactics'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 10, 'Staying on Track'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 1, 'Mandalay'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 2, 'The Glass Palace'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 3, 'Rangoon'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 4, 'The Road'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 5, 'India'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 6, 'War'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 7, 'Aftermath'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 8, 'Epilogue'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 1, 'Part 1 — I'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 2, 'Part 1 — II'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 3, 'Part 1 — III'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 4, 'Part 1 — IV'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 5, 'Part 1 — V'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 6, 'Part 1 — VI');

-- Extra members (hosts already added by trigger)
INSERT INTO public.session_members (session_id, user_id, joined_at) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', now() - interval '13 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', now() - interval '12 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', now() - interval '11 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', now() - interval '9 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', now() - interval '8 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '55555555-5555-5555-5555-555555555555', now() - interval '7 days'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', now() - interval '6 days'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', now() - interval '6 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', now() - interval '4 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', now() - interval '4 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '55555555-5555-5555-5555-555555555555', now() - interval '3 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '11111111-1111-1111-1111-111111111111', now() - interval '2 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '22222222-2222-2222-2222-222222222222', now() - interval '2 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '44444444-4444-4444-4444-444444444444', now() - interval '1 day');

-- Progress (latest row per user/session wins in the app)
INSERT INTO public.progress_entries (session_id, user_id, chapter_index, note, created_at) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 9, 'Finished!', now() - interval '1 day'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 7, 'Caught up this weekend', now() - interval '2 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 5, NULL, now() - interval '3 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 3, 'Slow but steady', now() - interval '4 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 8, NULL, now() - interval '1 day'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 6, NULL, now() - interval '2 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 4, NULL, now() - interval '3 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '55555555-5555-5555-5555-555555555555', 2, 'Just started', now() - interval '4 days'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 10, 'Done with the book', now() - interval '1 day'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 6, NULL, now() - interval '2 days'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', 4, NULL, now() - interval '3 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '44444444-4444-4444-4444-444444444444', 8, 'Beautiful ending', now() - interval '1 day'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', 5, NULL, now() - interval '2 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 3, NULL, now() - interval '3 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '55555555-5555-5555-5555-555555555555', 1, 'Chapter 1 done', now() - interval '4 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '55555555-5555-5555-5555-555555555555', 4, NULL, now() - interval '1 day'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '11111111-1111-1111-1111-111111111111', 3, NULL, now() - interval '2 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '22222222-2222-2222-2222-222222222222', 2, NULL, now() - interval '2 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '44444444-4444-4444-4444-444444444444', 1, NULL, now() - interval '3 days');

-- Discussion posts (fixed post UUIDs for replies/likes)
INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f1111111-1111-1111-1111-111111111111'::uuid,
  d.id,
  '11111111-1111-1111-1111-111111111111',
  NULL,
  'The green light metaphor hit differently on a re-read.',
  now() - interval '5 days'
FROM public.discussions d WHERE d.session_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f2222222-2222-2222-2222-222222222222'::uuid,
  d.id,
  '22222222-2222-2222-2222-222222222222',
  NULL,
  'Is Gatsby sympathetic or ridiculous? I go back and forth.',
  now() - interval '4 days'
FROM public.discussions d WHERE d.session_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f3333333-3333-3333-3333-333333333333'::uuid,
  d.id,
  '33333333-3333-3333-3333-333333333333',
  'f1111111-1111-1111-1111-111111111111'::uuid,
  'Both — that tension is the point, I think.',
  now() - interval '3 days'
FROM public.discussions d WHERE d.session_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f4444444-4444-4444-4444-444444444444'::uuid,
  d.id,
  '44444444-4444-4444-4444-444444444444',
  NULL,
  'Chapter 3 party scene — so exhausting in a good way.',
  now() - interval '2 days'
FROM public.discussions d WHERE d.session_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f5555555-5555-5555-5555-555555555555'::uuid,
  d.id,
  '22222222-2222-2222-2222-222222222222',
  NULL,
  'Scout''s voice makes this so accessible for new readers.',
  now() - interval '3 days'
FROM public.discussions d WHERE d.session_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f6666666-6666-6666-6666-666666666666'::uuid,
  d.id,
  '11111111-1111-1111-1111-111111111111',
  'f5555555-5555-5555-5555-555555555555'::uuid,
  'Agreed — perfect pick for our group.',
  now() - interval '2 days'
FROM public.discussions d WHERE d.session_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f7777777-7777-7777-7777-777777777777'::uuid,
  d.id,
  '44444444-4444-4444-4444-444444444444',
  NULL,
  'The Irrawaddy chapters are stunning. No spoilers please past ch.5.',
  now() - interval '2 days'
FROM public.discussions d WHERE d.session_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

INSERT INTO public.discussion_posts (id, discussion_id, author_id, parent_id, body, created_at)
SELECT
  'f8888888-8888-8888-8888-888888888888'::uuid,
  d.id,
  '55555555-5555-5555-5555-555555555555',
  NULL,
  'Big Brother energy from chapter 1. Already uneasy.',
  now() - interval '1 day'
FROM public.discussions d WHERE d.session_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';

-- Likes
INSERT INTO public.post_likes (post_id, user_id) VALUES
  ('f1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'),
  ('f1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333'),
  ('f1111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444'),
  ('f2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111'),
  ('f3333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111'),
  ('f3333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222'),
  ('f5555555-5555-5555-5555-555555555555', '33333333-3333-3333-3333-333333333333'),
  ('f7777777-7777-7777-7777-777777777777', '11111111-1111-1111-1111-111111111111'),
  ('f7777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222'),
  ('f8888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111');

COMMIT;

-- Summary
SELECT 'Seed complete' AS status,
  (SELECT count(*) FROM auth.users WHERE email LIKE '%@bookclub.test') AS seed_users,
  (SELECT count(*) FROM public.reading_sessions WHERE id IN (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'
  )) AS seed_sessions;
