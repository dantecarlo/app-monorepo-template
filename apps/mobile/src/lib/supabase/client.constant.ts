// Valid-format placeholders so the client never throws when env is absent
// (UI preview / dev without a backend). Real values come from apps/mobile/.env.
export const PLACEHOLDER_URL = 'https://placeholder.supabase.co'
export const PLACEHOLDER_ANON_KEY = 'public-anon-placeholder'

// What the client logs when it runs on the placeholders.
export const PLACEHOLDER_SETTINGS_WARNING =
  '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY — using placeholders. Auth and data calls fail until you add apps/mobile/.env.'
