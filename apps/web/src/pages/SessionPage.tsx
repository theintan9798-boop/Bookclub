import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import CopyLinkButton from '../components/CopyLinkButton';
import BookCover from '../components/BookCover';
import Avatar, { AvatarWithName } from '../components/Avatar';
import { Button, TextButton } from '../components/ui/Button';
import { Alert, BackLink, EmptyState, MutedText } from '../components/ui/Feedback';
import { Card, PageContainer } from '../components/ui/Layout';
import { FormStack, Input, Label, Select, Textarea } from '../components/ui/Form';
import {
  createPost,
  fetchChapters,
  fetchDiscussionPosts,
  fetchMembers,
  fetchProgress,
  fetchSession,
  formatSupabaseError,
  getDiscussionId,
  isActiveMember,
  joinSession,
  latestProgressByUser,
  leaveSession,
  submitProgress,
  toggleLike,
} from '../lib/sessions';
import { cn } from '../lib/cn';
import type { Chapter, DiscussionPost, ProgressEntry, ReadingSession, SessionMember } from '../types';

type Tab = 'overview' | 'progress' | 'discussion';

const tabs: Tab[] = ['overview', 'progress', 'discussion'];

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [session, setSession] = useState<ReadingSession | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [members, setMembers] = useState<SessionMember[]>([]);
  const [progressMap, setProgressMap] = useState<Map<string, ProgressEntry>>(new Map());
  const [posts, setPosts] = useState<DiscussionPost[]>([]);
  const [discussionId, setDiscussionId] = useState<string | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const s = await fetchSession(id);
      if (!s) {
        setError('Session not found or you do not have access.');
        setSession(null);
        return;
      }
      setSession(s);

      const [ch, mem, discId] = await Promise.all([
        fetchChapters(id),
        fetchMembers(id),
        getDiscussionId(id),
      ]);
      setChapters(ch);
      setMembers(mem);
      setDiscussionId(discId);

      const member = user ? await isActiveMember(id, user.id) : false;
      setIsMember(member);

      const entries = await fetchProgress(id);
      setProgressMap(latestProgressByUser(entries));

      if (discId) {
        const p = await fetchDiscussionPosts(discId, user?.id ?? null);
        setPosts(p);
      }
    } catch (e) {
      setError(formatSupabaseError(e));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleJoin() {
    if (!user || !id) return;
    setActionError(null);
    const err = await joinSession(id, user.id);
    if (err) setActionError(err);
    else await load();
  }

  async function handleLeave() {
    if (!user || !id) return;
    setActionError(null);
    const err = await leaveSession(id, user.id);
    if (err) setActionError(err);
    else await load();
  }

  if (loading) {
    return (
      <PageContainer>
        <EmptyState>Loading session…</EmptyState>
      </PageContainer>
    );
  }

  if (error || !session) {
    return (
      <PageContainer>
        <Alert variant="error">{error ?? 'Session not found'}</Alert>
        <BackLink to="/" className="mt-4">
          ← Back home
        </BackLink>
      </PageContainer>
    );
  }

  const rootPosts = posts.filter((p) => !p.parent_id);
  const repliesByParent = posts.reduce<Record<string, DiscussionPost[]>>((acc, p) => {
    if (p.parent_id) (acc[p.parent_id] ??= []).push(p);
    return acc;
  }, {});

  return (
    <PageContainer>
      <header className="mb-8">
        <BackLink to="/">← Home</BackLink>
        <div className="mt-2 flex items-start gap-5">
          <BookCover title={session.title} coverUrl={session.cover_url} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              {session.title}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              {session.author}
              <span className="mx-1.5 text-zinc-300">·</span>
              {session.chapter_count} chapters
              <span className="mx-1.5 text-zinc-300">·</span>
              <span className="capitalize">{session.visibility}</span>
            </p>
            {session.host && (
              <MutedText className="mt-2">Hosted by {session.host.display_name}</MutedText>
            )}
            {session.visibility === 'private' && (
              <MutedText className="mt-2">
                Private session — share the link so others can join after signing in.
              </MutedText>
            )}
          </div>
        </div>
      </header>

      {actionError && <Alert variant="error">{actionError}</Alert>}

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {user && !isMember && (
          <Button onClick={handleJoin}>Join session</Button>
        )}
        {user && isMember && (
          <Button variant="ghost" onClick={handleLeave}>
            Leave session
          </Button>
        )}
        {!user && (
          <MutedText>
            <Link
              to="/auth"
              state={{ from: `/sessions/${id}` }}
              className="font-medium text-brand-700 no-underline transition-all duration-200 ease-in-out hover:text-brand-800 hover:underline"
            >
              Sign in
            </Link>{' '}
            to join and participate.
          </MutedText>
        )}
        <CopyLinkButton path={`/sessions/${id}`} />
        <Button variant="ghost" size="sm" onClick={load}>
          Refresh
        </Button>
      </div>

      <div className="mb-6 flex gap-1 border-b border-zinc-200">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium capitalize transition-all duration-200 ease-in-out',
              'border-b-2 -mb-px',
              tab === t
                ? 'border-brand-700 text-brand-800'
                : 'border-transparent text-zinc-500 hover:text-zinc-800',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="animate-fade-in">
        {tab === 'overview' && (
          <OverviewTab chapters={chapters} members={members} progressMap={progressMap} />
        )}
        {tab === 'progress' && (
          <ProgressTab
            session={session}
            chapters={chapters}
            members={members}
            progressMap={progressMap}
            isMember={isMember}
            userId={user?.id}
            onUpdated={load}
          />
        )}
        {tab === 'discussion' && (
          <DiscussionTab
            discussionId={discussionId}
            rootPosts={rootPosts}
            repliesByParent={repliesByParent}
            isMember={isMember}
            userId={user?.id}
            onUpdated={load}
          />
        )}
      </div>
    </PageContainer>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </h2>
      {children}
    </section>
  );
}

function OverviewTab({
  chapters,
  members,
  progressMap,
}: {
  chapters: Chapter[];
  members: SessionMember[];
  progressMap: Map<string, ProgressEntry>;
}) {
  return (
    <>
      <Panel title="Chapters">
        <Card className="p-0 overflow-hidden">
          <ol className="divide-y divide-zinc-100">
            {chapters.map((ch) => (
              <li key={ch.id} className="px-5 py-3 text-sm text-zinc-700">
                {ch.title ?? `Chapter ${ch.index}`}
              </li>
            ))}
          </ol>
        </Card>
      </Panel>
      <Panel title={`Members (${members.length})`}>
        <Card className="p-0 overflow-hidden">
          <ul className="divide-y divide-zinc-100">
            {members.map((m) => {
              const prog = progressMap.get(m.user_id);
              return (
                <li key={m.id} className="px-5 py-3">
                  <AvatarWithName
                    user={m.profile}
                    subtitle={
                      prog
                        ? `Finished through ch. ${prog.chapter_index}`
                        : undefined
                    }
                  />
                </li>
              );
            })}
          </ul>
        </Card>
      </Panel>
    </>
  );
}

function ProgressTab({
  session,
  chapters,
  members,
  progressMap,
  isMember,
  userId,
  onUpdated,
}: {
  session: ReadingSession;
  chapters: Chapter[];
  members: SessionMember[];
  progressMap: Map<string, ProgressEntry>;
  isMember: boolean;
  userId?: string;
  onUpdated: () => void;
}) {
  const [chapterIndex, setChapterIndex] = useState(1);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSubmitting(true);
    setErr(null);
    const msg = await submitProgress(session.id, userId, chapterIndex, note);
    setSubmitting(false);
    if (msg) setErr(msg);
    else {
      setNote('');
      onUpdated();
    }
  }

  return (
    <>
      <Panel title="Everyone's progress">
        <Card className="p-0 overflow-hidden">
          <ul className="divide-y divide-zinc-100">
            {members.map((m) => {
              const prog = progressMap.get(m.user_id);
              const subtitle = prog
                ? `Finished through chapter ${prog.chapter_index}${prog.note ? ` (${prog.note})` : ''}`
                : 'No progress yet';
              return (
                <li key={m.id} className="px-5 py-3">
                  <AvatarWithName user={m.profile} subtitle={subtitle} />
                </li>
              );
            })}
          </ul>
        </Card>
      </Panel>

      {isMember && userId && (
        <Panel title="Update your progress">
          <Card>
            <FormStack onSubmit={handleSubmit}>
              <Label>
                Last chapter finished
                <Select
                  value={chapterIndex}
                  onChange={(e) => setChapterIndex(Number(e.target.value))}
                >
                  {chapters.map((ch) => (
                    <option key={ch.id} value={ch.index}>
                      {ch.title ?? `Chapter ${ch.index}`}
                    </option>
                  ))}
                </Select>
              </Label>
              <Label>
                Note (optional)
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Label>
              {err && <Alert variant="error">{err}</Alert>}
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving…' : 'Save progress'}
              </Button>
            </FormStack>
          </Card>
        </Panel>
      )}

      {!isMember && <EmptyState>Join the session to update your progress.</EmptyState>}
    </>
  );
}

function DiscussionTab({
  discussionId,
  rootPosts,
  repliesByParent,
  isMember,
  userId,
  onUpdated,
}: {
  discussionId: string | null;
  rootPosts: DiscussionPost[];
  repliesByParent: Record<string, DiscussionPost[]>;
  isMember: boolean;
  userId?: string;
  onUpdated: () => void;
}) {
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handlePost(e: FormEvent) {
    e.preventDefault();
    if (!discussionId || !userId || !body.trim()) return;
    setSubmitting(true);
    setErr(null);
    const msg = await createPost(discussionId, userId, body, replyTo ?? undefined);
    setSubmitting(false);
    if (msg) setErr(msg);
    else {
      setBody('');
      setReplyTo(null);
      onUpdated();
    }
  }

  async function handleLike(post: DiscussionPost) {
    if (!userId) return;
    const msg = await toggleLike(post.id, userId, !!post.liked_by_me);
    if (!msg) onUpdated();
  }

  function renderPost(post: DiscussionPost, isReply = false) {
    const replies = repliesByParent[post.id] ?? [];
    return (
      <article
        key={post.id}
        className={cn(
          'rounded-xl border border-gray-100 bg-white p-4 shadow-sm',
          isReply && 'ml-4 mt-3 border-zinc-100 bg-stone-50/80',
        )}
      >
        <header className="mb-2 flex items-start gap-3">
          <Avatar user={post.author} size="sm" className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-zinc-900">
                {post.author?.display_name ?? 'Reader'}
              </span>
              <time className="shrink-0 text-xs text-zinc-400">
                {new Date(post.created_at).toLocaleString()}
              </time>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
              {post.body}
            </p>
          </div>
        </header>
        <div className="ml-11 flex items-center gap-3">
          {isMember && userId && (
            <>
              <button
                type="button"
                onClick={() => handleLike(post)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                  'transition-all duration-200 ease-in-out',
                  post.liked_by_me
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50',
                )}
              >
                ♥ {post.like_count ?? 0}
              </button>
              {!isReply && (
                <TextButton className="text-xs" onClick={() => setReplyTo(post.id)}>
                  Reply
                </TextButton>
              )}
            </>
          )}
          {!isMember && (post.like_count ?? 0) > 0 && (
            <span className="text-xs text-zinc-500">♥ {post.like_count}</span>
          )}
        </div>
        {replies.map((r) => renderPost(r, true))}
      </article>
    );
  }

  return (
    <>
      {rootPosts.length === 0 ? (
        <EmptyState>No posts yet. Start the conversation!</EmptyState>
      ) : (
        <div className="mb-6 space-y-4">{rootPosts.map((p) => renderPost(p))}</div>
      )}

      {isMember && userId && discussionId && (
        <Card>
          <FormStack onSubmit={handlePost}>
            {replyTo && (
              <MutedText>
                Replying to a post.{' '}
                <TextButton onClick={() => setReplyTo(null)}>Cancel</TextButton>
              </MutedText>
            )}
            <Label>
              {replyTo ? 'Your reply' : 'New post'}
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                required
                placeholder="Plain text only"
              />
            </Label>
            {err && <Alert variant="error">{err}</Alert>}
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Posting…' : 'Post'}
            </Button>
          </FormStack>
        </Card>
      )}

      {!isMember && (
        <EmptyState className="mt-4">Join the session to post and like comments.</EmptyState>
      )}
    </>
  );
}
