import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const storageBucket =
  import.meta.env.VITE_SUPABASE_STORAGE_BUCKET?.trim() || 'chill-zone-landing-media';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

export function getPublicImageUrl(path) {
  if (!supabase || !path) return null;
  return supabase.storage.from(storageBucket).getPublicUrl(path).data.publicUrl;
}
