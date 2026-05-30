import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile } from '../lib/profile';
import AvatarUpload from '../components/AvatarUpload';
import { Button } from '../components/ui/Button';
import { BackLink, Alert, MutedText } from '../components/ui/Feedback';
import { Card, PageContainer, PageHeader } from '../components/ui/Layout';
import { FormStack, Input, Label, Textarea } from '../components/ui/Form';

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setBio(profile.bio ?? '');
    }
  }, [profile]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    const { error: err } = await updateProfile(user.id, {
      display_name: displayName,
      bio: bio || null,
      avatar_url: profile?.avatar_url ?? null,
    });

    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    await refreshProfile();
    setSuccess(true);
  }

  return (
    <PageContainer narrow>
      <PageHeader
        backLink={<BackLink to="/">← Home</BackLink>}
        title="Your profile"
        subtitle="How you appear in sessions and discussions."
      />

      <Card>
        {user && (
          <AvatarUpload userId={user.id} profile={profile} onUpdated={refreshProfile} />
        )}

        <FormStack onSubmit={handleSubmit} className="space-y-6">
          <Label>
            Display name
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              maxLength={80}
            />
          </Label>
          <Label>
            Bio (optional)
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={300}
              placeholder="A line about you"
            />
          </Label>

          {error && <Alert variant="error">{error}</Alert>}
          {success && <Alert variant="success">Profile saved.</Alert>}

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save profile'}
          </Button>
        </FormStack>
      </Card>

      <MutedText className="mt-6 text-center">Signed in as {user?.email}</MutedText>
    </PageContainer>
  );
}
