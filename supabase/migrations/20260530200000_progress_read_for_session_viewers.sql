-- Allow anyone who can view a session (public or member) to read progress entries
DROP POLICY IF EXISTS "progress_entries_select" ON public.progress_entries;

CREATE POLICY "progress_entries_select"
  ON public.progress_entries FOR SELECT
  USING (public.can_read_session(session_id));
