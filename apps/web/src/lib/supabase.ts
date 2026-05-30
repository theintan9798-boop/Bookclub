import { createSupabaseClient } from '@bookclub/core';

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createSupabaseClient({ url, publishableKey });
