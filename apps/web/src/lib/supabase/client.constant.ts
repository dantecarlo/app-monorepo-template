// Why the browser client cannot be built without the public Supabase settings.
export const SUPABASE_SETTINGS_MISSING_ERROR =
  'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill in your Supabase credentials. The template uses mock data by default — Supabase is only required when you wire up real API calls.'
