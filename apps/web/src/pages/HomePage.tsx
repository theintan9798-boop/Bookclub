import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import SessionCard from '../components/SessionCard';
import { LinkButton } from '../components/ui/Button';
import { Alert, EmptyState } from '../components/ui/Feedback';
import { SearchInput } from '../components/ui/Form';
import { PageContainer, PageHeader, Section } from '../components/ui/Layout';
import {
  fetchMySessions,
  fetchPublicSessions,
  filterSessionsByQuery,
  formatSupabaseError,
} from '../lib/sessions';
import type { ReadingSession } from '../types';

export default function HomePage() {
  const { user } = useAuth();
  const [publicSessions, setPublicSessions] = useState<ReadingSession[]>([]);
  const [mySessions, setMySessions] = useState<ReadingSession[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const pub = await fetchPublicSessions(search);
        if (!cancelled) setPublicSessions(pub);
        if (user) {
          const mine = await fetchMySessions(user.id);
          if (!cancelled) setMySessions(mine);
        } else if (!cancelled) {
          setMySessions([]);
        }
      } catch (e) {
        if (!cancelled) setError(formatSupabaseError(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    const timer = setTimeout(load, search ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user, search]);

  const filteredMine = useMemo(
    () => filterSessionsByQuery(mySessions, search),
    [mySessions, search],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Reading together"
        subtitle="Join a book session, track your progress, and discuss with others."
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by book title or author…"
        aria-label="Search sessions"
      />

      {error && <Alert variant="error">{error}</Alert>}

      {user && (
        <Section
          title="My sessions"
          action={
            <LinkButton to="/sessions/new" variant="primary" size="sm">
              Create session
            </LinkButton>
          }
        >
          {loading ? (
            <EmptyState>Loading…</EmptyState>
          ) : filteredMine.length === 0 ? (
            <EmptyState>
              {search ? 'No matching sessions in your list.' : "You haven't joined any sessions yet."}
            </EmptyState>
          ) : (
            <div className="grid gap-3">
              {filteredMine.map((s) => (
                <SessionCard key={s.id} session={s} />
              ))}
            </div>
          )}
        </Section>
      )}

      <Section title="Public sessions">
        {loading ? (
          <EmptyState>Loading…</EmptyState>
        ) : publicSessions.length === 0 ? (
          <EmptyState>
            {search
              ? 'No public sessions match your search.'
              : 'No public sessions yet. Be the first to create one!'}
          </EmptyState>
        ) : (
          <div className="grid gap-3">
            {publicSessions.map((s) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        )}
      </Section>

      {!user && (
        <p className="text-center text-sm text-zinc-500">
          <Link
            to="/auth"
            className="font-medium text-brand-700 no-underline transition-all duration-200 ease-in-out hover:text-brand-800 hover:underline"
          >
            Sign in
          </Link>{' '}
          to create sessions, join, and post in discussions.
        </p>
      )}
    </PageContainer>
  );
}
