import {
  type BackendClientType,
  createSupabaseClient
} from '@app/supabase'

import { SUPABASE_SETTINGS_MISSING_ERROR } from '@/lib/supabase/client.constant'

/**
 * Browser-side Supabase client — thin wrapper over the single typed source
 * (@app/supabase). The client is the opaque BackendClientType, which only the
 * package's adapters unwrap, so the app names no Supabase type.
 *
 * Required env vars (add to .env.local):
 *   NEXT_PUBLIC_SUPABASE_URL       — your Supabase project URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY  — your project anon/public key
 *
 * Import this only from client components and hooks ('use client').
 * For Server Components and Route Handlers, use the server factory instead.
 *
 * NOTE: The template uses mock data by default. Supabase is only required
 * when you swap the service layer for real API calls.
 */
const supabaseClient: { current: BackendClientType | undefined } = {
  current: undefined
}

export const getSupabaseClient = (): BackendClientType => {
  if (supabaseClient.current) {
    return supabaseClient.current
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(SUPABASE_SETTINGS_MISSING_ERROR)
  }

  supabaseClient.current = createSupabaseClient({ anonKey, url })
  return supabaseClient.current
}
