import { supabase } from './supabase';

const BUCKET = 'avatars';
const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function extensionFor(file: File): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  return map[file.type] ?? 'jpg';
}

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return 'Use a JPEG, PNG, WebP, or GIF image.';
  }
  if (file.size > MAX_BYTES) {
    return 'Image must be 2 MB or smaller.';
  }
  return null;
}

export async function uploadAvatar(
  userId: string,
  file: File,
): Promise<{ publicUrl: string | null; error: string | null }> {
  const validation = validateAvatarFile(file);
  if (validation) return { publicUrl: null, error: validation };

  const ext = extensionFor(file);
  const path = `${userId}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type, cacheControl: '3600' });

  if (uploadError) return { publicUrl: null, error: uploadError.message };

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  const publicUrl = `${data.publicUrl}?v=${Date.now()}`;
  return { publicUrl, error: null };
}

export async function removeAvatar(userId: string): Promise<string | null> {
  const { data: files, error: listError } = await supabase.storage.from(BUCKET).list(userId);
  if (listError) return listError.message;

  if (files?.length) {
    const paths = files.map((f) => `${userId}/${f.name}`);
    const { error: removeError } = await supabase.storage.from(BUCKET).remove(paths);
    if (removeError) return removeError.message;
  }
  return null;
}
