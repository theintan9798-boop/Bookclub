import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type SupabaseEnv = {
  url: string;
  publishableKey: string;
};

export function createSupabaseClient(env: SupabaseEnv): SupabaseClient {
  const { url, publishableKey } = env;

  if (!url?.trim()) {
    throw new Error('Supabase URL is missing.');
  }
  if (!publishableKey?.trim()) {
    throw new Error('Supabase publishable key is missing.');
  }

  return createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  });
}

/** Quick connectivity check (works before migrations; expects empty or existing tables). */
export async function checkSupabaseConnection(
  client: SupabaseClient,
): Promise<{ ok: boolean; message: string }> {
  const { error } = await client.from('profiles').select('id').limit(1);

  if (!error) {
    return { ok: true, message: 'Connected. Database schema is ready.' };
  }

  if (error.code === 'PGRST205' || error.message.includes('does not exist')) {
    return {
      ok: true,
      message:
        'Connected to Supabase. Run the SQL migration in the dashboard (see SUPABASE_SETUP.md).',
    };
  }

  return { ok: false, message: error.message };
}
