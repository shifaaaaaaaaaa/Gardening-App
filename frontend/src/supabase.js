import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function isValidProjectUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

function isValidPublishableKey(value) {
  // Supabase supports the current sb_publishable_ format and legacy anon JWTs.
  return value?.startsWith('sb_publishable_') || value?.startsWith('eyJ');
}

export const supabaseConfigurationError = !url || !publishableKey
  ? 'Add your Supabase project URL and publishable key to frontend/.env.local.'
  : !isValidProjectUrl(url)
    ? 'VITE_SUPABASE_URL must be your https://…supabase.co project URL.'
    : !isValidPublishableKey(publishableKey)
      ? 'VITE_SUPABASE_PUBLISHABLE_KEY is not a valid Supabase publishable key.'
      : null;

export const isSupabaseConfigured = !supabaseConfigurationError;

export const supabase = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
