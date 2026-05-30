import { useRef, useState } from 'react';
import Avatar from './Avatar';
import { Button } from './ui/Button';
import { Alert } from './ui/Feedback';
import { removeAvatar, uploadAvatar, validateAvatarFile } from '../lib/avatar';
import { updateProfile } from '../lib/profile';
import type { Profile } from '../types';

export default function AvatarUpload({
  userId,
  profile,
  onUpdated,
}: {
  userId: string;
  profile: Profile | null;
  onUpdated: () => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const displayProfile = preview
    ? { display_name: profile?.display_name ?? 'Reader', avatar_url: preview }
    : profile;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setSuccess(false);
    const validation = validateAvatarFile(file);
    if (validation) {
      setError(validation);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploading(true);

    const { publicUrl, error: uploadErr } = await uploadAvatar(userId, file);
    if (uploadErr || !publicUrl) {
      setUploading(false);
      setPreview(null);
      URL.revokeObjectURL(objectUrl);
      setError(uploadErr ?? 'Upload failed');
      return;
    }

    const { error: profileErr } = await updateProfile(userId, {
      display_name: profile?.display_name ?? 'Reader',
      bio: profile?.bio ?? null,
      avatar_url: publicUrl,
    });

    setUploading(false);
    URL.revokeObjectURL(objectUrl);

    if (profileErr) {
      setPreview(null);
      setError(profileErr);
      return;
    }

    setPreview(null);
    setSuccess(true);
    await onUpdated();
  }

  async function handleRemove() {
    setError(null);
    setSuccess(false);
    setUploading(true);

    const removeErr = await removeAvatar(userId);
    if (removeErr) {
      setUploading(false);
      setError(removeErr);
      return;
    }

    const { error: profileErr } = await updateProfile(userId, {
      display_name: profile?.display_name ?? 'Reader',
      bio: profile?.bio ?? null,
      avatar_url: null,
    });

    setUploading(false);
    if (profileErr) {
      setError(profileErr);
      return;
    }

    setPreview(null);
    setSuccess(true);
    await onUpdated();
  }

  return (
    <div className="flex flex-col items-center gap-4 border-b border-zinc-100 pb-6 mb-2">
      <Avatar user={displayProfile} size="xl" />
      <p className="text-sm text-zinc-500 text-center">
        Your photo is visible to everyone in sessions and discussions.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? 'Uploading…' : profile?.avatar_url || preview ? 'Change photo' : 'Upload photo'}
        </Button>
        {(profile?.avatar_url || preview) && (
          <Button type="button" variant="ghost" size="sm" disabled={uploading} onClick={handleRemove}>
            Remove
          </Button>
        )}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {success && !error && <Alert variant="success">Photo updated.</Alert>}
    </div>
  );
}
