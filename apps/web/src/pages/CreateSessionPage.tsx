import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { createSession, parseChapterInput } from '../lib/sessions';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Feedback';
import { Card, PageContainer, PageHeader } from '../components/ui/Layout';
import { FormStack, Input, Label, Textarea } from '../components/ui/Form';
import { cn } from '../lib/cn';

export default function CreateSessionPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [chaptersRaw, setChaptersRaw] = useState('12');
  const [coverUrl, setCoverUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;

    const { count, titles } = parseChapterInput(chaptersRaw);
    if (count < 1) {
      setError('Add at least one chapter (e.g. type 12 for 12 chapters, or one title per line).');
      return;
    }

    setSubmitting(true);
    setError(null);

    const { sessionId, error: err } = await createSession({
      hostId: user.id,
      hostDisplayName: profile?.display_name ?? user.email?.split('@')[0] ?? 'Reader',
      title,
      author,
      visibility,
      chapterCount: count,
      chapterTitles: titles,
      coverUrl: coverUrl || undefined,
    });

    setSubmitting(false);
    if (err || !sessionId) {
      setError(err ?? 'Could not create session');
      return;
    }
    navigate(`/sessions/${sessionId}`);
  }

  return (
    <PageContainer narrow>
      <PageHeader
        title="New reading session"
        subtitle="Title, author, and chapters cannot be changed after creation."
      />

      <Card>
        <FormStack onSubmit={handleSubmit}>
          <Label>
            Book title
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </Label>
          <Label>
            Author
            <Input value={author} onChange={(e) => setAuthor(e.target.value)} required />
          </Label>
          <Label hint="Optional link to a book cover image (JPEG, PNG, etc.).">
            Cover image URL (optional)
            <Input
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://…"
            />
          </Label>

          <fieldset className="space-y-3 border-0 p-0">
            <legend className="mb-2 text-sm font-medium text-zinc-700">Visibility</legend>
            {(
              [
                ['public', 'Public — anyone can browse and join'],
                ['private', 'Private — only people with the link who join can see it'],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-all duration-200 ease-in-out',
                  visibility === value
                    ? 'border-brand-300 bg-brand-50/50 ring-1 ring-brand-200'
                    : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50/50',
                )}
              >
                <input
                  type="radio"
                  name="visibility"
                  checked={visibility === value}
                  onChange={() => setVisibility(value)}
                  className="mt-0.5 accent-brand-700"
                />
                <span className="text-sm text-zinc-700">{label}</span>
              </label>
            ))}
          </fieldset>

          <Label
            hint="Enter a number for untitled chapters, or one chapter title per line."
          >
            Chapters
            <Textarea
              value={chaptersRaw}
              onChange={(e) => setChaptersRaw(e.target.value)}
              rows={5}
              placeholder={'12\n\nor one per line:\nChapter 1\nChapter 2'}
              required
            />
          </Label>

          {error && <Alert variant="error">{error}</Alert>}

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create session'}
          </Button>
        </FormStack>
      </Card>
    </PageContainer>
  );
}
