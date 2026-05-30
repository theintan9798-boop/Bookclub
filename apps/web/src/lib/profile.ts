import { supabase } from './supabase';
import type { Profile } from '../types';

export async function updateProfile(
  userId: string,
  input: { display_name: string; bio: string | null; avatar_url: string | null },
): Promise<{ profile: Profile | null; error: string | null }> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: input.display_name.trim(),
      bio: input.bio?.trim() || null,
      avatar_url: input.avatar_url?.trim() || null,
    })
    .eq('id', userId)
    .select('id, display_name, avatar_url, bio')
    .single();

  if (error) return { profile: null, error: error.message };
  return { profile: data as Profile, error: null };
}
