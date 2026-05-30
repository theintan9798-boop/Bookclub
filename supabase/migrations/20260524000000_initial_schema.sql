-- Books & Friends — initial schema, triggers, RLS

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
CREATE TYPE public.session_visibility AS ENUM ('public', 'private');
CREATE TYPE public.member_role AS ENUM ('participant');

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_url text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Reading sessions & chapters
-- ---------------------------------------------------------------------------
CREATE TABLE public.reading_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text NOT NULL,
  author text NOT NULL,
  description text,
  cover_url text,
  visibility public.session_visibility NOT NULL DEFAULT 'public',
  chapter_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reading_sessions_chapter_count_non_negative CHECK (chapter_count >= 0)
);

CREATE TABLE public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.reading_sessions (id) ON DELETE CASCADE,
  index int NOT NULL,
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chapters_index_positive CHECK (index >= 1),
  CONSTRAINT chapters_session_index_unique UNIQUE (session_id, index)
);

-- ---------------------------------------------------------------------------
-- Membership & progress
-- ---------------------------------------------------------------------------
CREATE TABLE public.session_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.reading_sessions (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  role public.member_role NOT NULL DEFAULT 'participant',
  joined_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz
);

CREATE UNIQUE INDEX session_members_active_unique
  ON public.session_members (session_id, user_id)
  WHERE left_at IS NULL;

CREATE INDEX session_members_user_active_idx
  ON public.session_members (user_id)
  WHERE left_at IS NULL;

CREATE TABLE public.progress_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.reading_sessions (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  chapter_index int NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT progress_chapter_index_positive CHECK (chapter_index >= 1)
);

CREATE INDEX progress_entries_session_user_created_idx
  ON public.progress_entries (session_id, user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Discussion
-- ---------------------------------------------------------------------------
CREATE TABLE public.discussions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE REFERENCES public.reading_sessions (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.discussion_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discussion_id uuid NOT NULL REFERENCES public.discussions (id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.discussion_posts (id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT discussion_posts_body_not_empty CHECK (char_length(trim(body)) > 0)
);

CREATE INDEX discussion_posts_discussion_created_idx
  ON public.discussion_posts (discussion_id, created_at);

CREATE TABLE public.post_likes (
  post_id uuid NOT NULL REFERENCES public.discussion_posts (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX post_likes_post_id_idx ON public.post_likes (post_id);

CREATE INDEX reading_sessions_public_list_idx
  ON public.reading_sessions (created_at DESC)
  WHERE visibility = 'public';

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_active_session_member(p_session_id uuid, p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.session_members sm
    WHERE sm.session_id = p_session_id
      AND sm.user_id = p_user_id
      AND sm.left_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.can_read_session(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.reading_sessions rs
    WHERE rs.id = p_session_id
      AND (
        rs.visibility = 'public'
        OR public.is_active_session_member(rs.id, auth.uid())
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.discussion_id_for_session(p_session_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id FROM public.discussions d WHERE d.session_id = p_session_id LIMIT 1;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1), 'Reader')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_reading_session_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
BEGIN
  INSERT INTO public.discussions (session_id) VALUES (NEW.id);
  INSERT INTO public.session_members (session_id, user_id, role)
  VALUES (NEW.id, NEW.host_id, 'participant');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_reading_session_created
  AFTER INSERT ON public.reading_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_reading_session_created();

CREATE OR REPLACE FUNCTION public.enforce_discussion_post_parent()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  parent_parent_id uuid;
BEGIN
  IF NEW.parent_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT dp.parent_id INTO parent_parent_id
  FROM public.discussion_posts dp
  WHERE dp.id = NEW.parent_id;

  IF parent_parent_id IS NOT NULL THEN
    RAISE EXCEPTION 'Replies can only be one level deep';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER discussion_posts_parent_depth
  BEFORE INSERT OR UPDATE ON public.discussion_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_discussion_post_parent();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER reading_sessions_updated_at
  BEFORE UPDATE ON public.reading_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "profiles_select_all"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- reading_sessions
CREATE POLICY "reading_sessions_select"
  ON public.reading_sessions FOR SELECT
  USING (public.can_read_session(id));

CREATE POLICY "reading_sessions_insert"
  ON public.reading_sessions FOR INSERT
  TO authenticated
  WITH CHECK (host_id = auth.uid());

CREATE POLICY "reading_sessions_select_host"
  ON public.reading_sessions FOR SELECT
  TO authenticated
  USING (host_id = auth.uid());

-- chapters
CREATE POLICY "chapters_select"
  ON public.chapters FOR SELECT
  USING (public.can_read_session(session_id));

CREATE POLICY "chapters_insert_host"
  ON public.chapters FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reading_sessions rs
      WHERE rs.id = session_id AND rs.host_id = auth.uid()
    )
  );

-- session_members
CREATE POLICY "session_members_select"
  ON public.session_members FOR SELECT
  USING (public.can_read_session(session_id));

CREATE POLICY "session_members_insert_self"
  ON public.session_members FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      EXISTS (
        SELECT 1 FROM public.reading_sessions rs
        WHERE rs.id = session_id AND rs.visibility = 'public'
      )
      OR EXISTS (
        SELECT 1 FROM public.reading_sessions rs
        WHERE rs.id = session_id AND rs.visibility = 'private'
      )
    )
  );

CREATE POLICY "session_members_update_leave_self"
  ON public.session_members FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- progress_entries
CREATE POLICY "progress_entries_select"
  ON public.progress_entries FOR SELECT
  USING (public.can_read_session(session_id));

CREATE POLICY "progress_entries_insert_own"
  ON public.progress_entries FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_active_session_member(session_id)
  );

-- discussions
CREATE POLICY "discussions_select"
  ON public.discussions FOR SELECT
  USING (public.can_read_session(session_id));

CREATE POLICY "discussions_insert_session_host"
  ON public.discussions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reading_sessions rs
      WHERE rs.id = session_id AND rs.host_id = auth.uid()
    )
  );

-- discussion_posts
CREATE POLICY "discussion_posts_select"
  ON public.discussion_posts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.discussions d
      WHERE d.id = discussion_id AND public.can_read_session(d.session_id)
    )
  );

CREATE POLICY "discussion_posts_insert"
  ON public.discussion_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.discussions d
      WHERE d.id = discussion_id
        AND public.is_active_session_member(d.session_id)
    )
  );

-- post_likes
CREATE POLICY "post_likes_select"
  ON public.post_likes FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.discussion_posts dp
      JOIN public.discussions d ON d.id = dp.discussion_id
      WHERE dp.id = post_id AND public.can_read_session(d.session_id)
    )
  );

CREATE POLICY "post_likes_insert"
  ON public.post_likes FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.discussion_posts dp
      JOIN public.discussions d ON d.id = dp.discussion_id
      WHERE dp.id = post_id
        AND public.is_active_session_member(d.session_id)
    )
  );

CREATE POLICY "post_likes_delete_own"
  ON public.post_likes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;
