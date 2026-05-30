-- Fix: session create failed because AFTER INSERT trigger inserts into
-- discussions (no INSERT policy) and SECURITY DEFINER still enforces RLS.

-- Bootstrap trigger bypasses RLS for discussion + host membership rows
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

-- Profile on sign-up (same issue if profiles INSERT was blocked)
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

-- Explicit policies (backup if triggers change later)
CREATE POLICY "discussions_insert_session_host"
  ON public.discussions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reading_sessions rs
      WHERE rs.id = session_id AND rs.host_id = auth.uid()
    )
  );

CREATE POLICY "reading_sessions_select_host"
  ON public.reading_sessions FOR SELECT
  TO authenticated
  USING (host_id = auth.uid());
