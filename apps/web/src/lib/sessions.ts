import { supabase } from './supabase';
import type { Chapter, DiscussionPost, ProgressEntry, ReadingSession, SessionMember } from '../types';

/** Explicit FK hints — required where PostgREST finds multiple relationships (e.g. post_likes). */
const HOST_PROFILE = 'profiles!reading_sessions_host_id_fkey(id, display_name, avatar_url)';
const MEMBER_PROFILE = 'profiles!session_members_user_id_fkey(id, display_name, avatar_url)';
const PROGRESS_PROFILE = 'profiles!progress_entries_user_id_fkey(id, display_name, avatar_url)';
const AUTHOR_PROFILE = 'profiles!discussion_posts_author_id_fkey(id, display_name, avatar_url)';

export function formatSupabaseError(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

export async function fetchPublicSessions(search?: string): Promise<ReadingSession[]> {
  const q = search?.trim();
  let query = supabase
    .from('reading_sessions')
    .select(`*, host:${HOST_PROFILE}`)
    .eq('visibility', 'public')
    .order('created_at', { ascending: false });

  if (q) {
    const pattern = `%${q}%`;
    query = query.or(`title.ilike.${pattern},author.ilike.${pattern}`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ReadingSession[];
}

export function filterSessionsByQuery(sessions: ReadingSession[], search: string): ReadingSession[] {
  const q = search.trim().toLowerCase();
  if (!q) return sessions;
  return sessions.filter(
    (s) => s.title.toLowerCase().includes(q) || s.author.toLowerCase().includes(q),
  );
}

export async function fetchMySessions(userId: string): Promise<ReadingSession[]> {
  const { data: memberships, error: memErr } = await supabase
    .from('session_members')
    .select('session_id')
    .eq('user_id', userId)
    .is('left_at', null);

  if (memErr) throw memErr;
  const ids = (memberships ?? []).map((m) => m.session_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('reading_sessions')
    .select(`*, host:${HOST_PROFILE}`)
    .in('id', ids)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as ReadingSession[];
}

export async function fetchSession(id: string): Promise<ReadingSession | null> {
  const { data, error } = await supabase
    .from('reading_sessions')
    .select(`*, host:${HOST_PROFILE}`)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data as ReadingSession | null;
}

export async function fetchChapters(sessionId: string): Promise<Chapter[]> {
  const { data, error } = await supabase
    .from('chapters')
    .select('*')
    .eq('session_id', sessionId)
    .order('index');

  if (error) throw error;
  return data ?? [];
}

export async function fetchMembers(sessionId: string): Promise<SessionMember[]> {
  const { data, error } = await supabase
    .from('session_members')
    .select(`*, profile:${MEMBER_PROFILE}`)
    .eq('session_id', sessionId)
    .is('left_at', null)
    .order('joined_at');

  if (error) throw error;
  return (data ?? []) as SessionMember[];
}

export async function isActiveMember(sessionId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('session_members')
    .select('id')
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .is('left_at', null)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

export async function joinSession(sessionId: string, userId: string): Promise<string | null> {
  const { error } = await supabase.from('session_members').insert({
    session_id: sessionId,
    user_id: userId,
    role: 'participant',
  });

  if (error) {
    if (error.code === '23505') return null;
    return error.message;
  }
  return null;
}

export async function leaveSession(sessionId: string, userId: string): Promise<string | null> {
  const { error } = await supabase
    .from('session_members')
    .update({ left_at: new Date().toISOString() })
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .is('left_at', null);

  return error?.message ?? null;
}

export async function fetchProgress(sessionId: string): Promise<ProgressEntry[]> {
  const { data, error } = await supabase
    .from('progress_entries')
    .select(`*, profile:${PROGRESS_PROFILE}`)
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as ProgressEntry[];
}

export function latestProgressByUser(entries: ProgressEntry[]): Map<string, ProgressEntry> {
  const map = new Map<string, ProgressEntry>();
  for (const e of entries) {
    if (!map.has(e.user_id)) map.set(e.user_id, e);
  }
  return map;
}

export async function submitProgress(
  sessionId: string,
  userId: string,
  chapterIndex: number,
  note?: string,
): Promise<string | null> {
  const { error } = await supabase.from('progress_entries').insert({
    session_id: sessionId,
    user_id: userId,
    chapter_index: chapterIndex,
    note: note?.trim() || null,
  });
  return error?.message ?? null;
}

export async function getDiscussionId(sessionId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('discussions')
    .select('id')
    .eq('session_id', sessionId)
    .maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

export async function fetchDiscussionPosts(
  discussionId: string,
  userId: string | null,
): Promise<DiscussionPost[]> {
  const { data: posts, error } = await supabase
    .from('discussion_posts')
    .select(`*, author:${AUTHOR_PROFILE}`)
    .eq('discussion_id', discussionId)
    .is('deleted_at', null)
    .order('created_at');

  if (error) throw error;
  if (!posts?.length) return [];

  const postIds = posts.map((p) => p.id);
  const { data: likes, error: likesErr } = await supabase
    .from('post_likes')
    .select('post_id, user_id')
    .in('post_id', postIds);

  if (likesErr) throw likesErr;

  const countMap = new Map<string, number>();
  const myLikes = new Set<string>();
  for (const like of likes ?? []) {
    countMap.set(like.post_id, (countMap.get(like.post_id) ?? 0) + 1);
    if (userId && like.user_id === userId) myLikes.add(like.post_id);
  }

  return posts.map((p) => ({
    ...p,
    like_count: countMap.get(p.id) ?? 0,
    liked_by_me: myLikes.has(p.id),
  })) as DiscussionPost[];
}

export async function createPost(
  discussionId: string,
  authorId: string,
  body: string,
  parentId?: string,
): Promise<string | null> {
  const { error } = await supabase.from('discussion_posts').insert({
    discussion_id: discussionId,
    author_id: authorId,
    body: body.trim(),
    parent_id: parentId ?? null,
  });
  return error?.message ?? null;
}

export async function toggleLike(
  postId: string,
  userId: string,
  liked: boolean,
): Promise<string | null> {
  if (liked) {
    const { error } = await supabase
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return error?.message ?? null;
  }
  const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
  return error?.message ?? null;
}

async function ensureProfile(userId: string, displayName: string): Promise<string | null> {
  const { data: existing } = await supabase.from('profiles').select('id').eq('id', userId).maybeSingle();
  if (existing) return null;

  const { error } = await supabase.from('profiles').insert({
    id: userId,
    display_name: displayName.trim() || 'Reader',
  });
  return error?.message ?? null;
}

export async function createSession(input: {
  hostId: string;
  hostDisplayName: string;
  title: string;
  author: string;
  visibility: 'public' | 'private';
  chapterCount: number;
  chapterTitles: string[];
  coverUrl?: string;
}): Promise<{ sessionId: string | null; error: string | null }> {
  const profileErr = await ensureProfile(input.hostId, input.hostDisplayName);
  if (profileErr) return { sessionId: null, error: profileErr };

  const { data: session, error: sessionErr } = await supabase
    .from('reading_sessions')
    .insert({
      host_id: input.hostId,
      title: input.title.trim(),
      author: input.author.trim(),
      cover_url: input.coverUrl?.trim() || null,
      visibility: input.visibility,
      chapter_count: input.chapterCount,
    })
    .select('id')
    .single();

  if (sessionErr) return { sessionId: null, error: sessionErr.message };

  const chapters = Array.from({ length: input.chapterCount }, (_, i) => ({
    session_id: session.id,
    index: i + 1,
    title: input.chapterTitles[i]?.trim() || null,
  }));

  const { error: chErr } = await supabase.from('chapters').insert(chapters);
  if (chErr) return { sessionId: null, error: chErr.message };

  return { sessionId: session.id, error: null };
}

export function parseChapterInput(raw: string): { count: number; titles: string[] } {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { count: 0, titles: [] };

  if (lines.length === 1 && /^\d+$/.test(lines[0])) {
    const count = parseInt(lines[0], 10);
    return { count, titles: [] };
  }

  return { count: lines.length, titles: lines };
}
