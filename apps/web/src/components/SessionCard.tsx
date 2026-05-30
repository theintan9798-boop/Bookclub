import { Link } from 'react-router-dom';
import type { ReadingSession } from '../types';
import BookCover from './BookCover';
import { cn } from '../lib/cn';

export default function SessionCard({ session }: { session: ReadingSession }) {
  return (
    <Link
      to={`/sessions/${session.id}`}
      className={cn(
        'group block rounded-xl border border-gray-100 bg-white p-5 shadow-sm no-underline',
        'transition-all duration-200 ease-in-out',
        'hover:border-brand-200 hover:shadow-md hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
      )}
    >
      <div className="flex items-start gap-4">
        <BookCover title={session.title} coverUrl={session.cover_url} size="md" />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-zinc-900 transition-colors duration-200 group-hover:text-brand-800">
            {session.title}
          </h3>
          <p className="mt-1.5 text-sm text-gray-500">
            {session.author}
            <span className="mx-1.5 text-zinc-300" aria-hidden>
              ·
            </span>
            {session.chapter_count} chapters
            <span className="mx-1.5 text-zinc-300" aria-hidden>
              ·
            </span>
            <span className="capitalize">{session.visibility}</span>
          </p>
          {session.host && (
            <p className="mt-2 text-xs text-zinc-400">Hosted by {session.host.display_name}</p>
          )}
        </div>
      </div>
    </Link>
  );
}
