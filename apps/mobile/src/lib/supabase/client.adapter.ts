import {
  type BackendClientType,
  createSupabaseClient
} from '@app/supabase'

import {
  PLACEHOLDER_ANON_KEY,
  PLACEHOLDER_URL
} from '@/lib/supabase/client.constant'

const url = process.env['EXPO_PUBLIC_SUPABASE_URL'] ?? PLACEHOLDER_URL
const anonKey =
  process.env['EXPO_PUBLIC_SUPABASE_ANON_KEY'] ?? PLACEHOLDER_ANON_KEY

/** Whether both public Supabase settings are set, rather than a placeholder. */
export const hasSupabaseSettings = (): boolean =>
  url !== PLACEHOLDER_URL && anonKey !== PLACEHOLDER_ANON_KEY

if (!hasSupabaseSettings()) {
  console.warn(
    '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY — ' +
      'using placeholders. Auth and data calls fail until you add apps/mobile/.env.'
  )
}

/**
 * Thin app wrapper over the single typed source (@app/supabase): the client
 * is the opaque BackendClientType, which only the package's adapters unwrap,
 * so the app names no Supabase type.
 *
 * To persist sessions on device, install
 * @react-native-async-storage/async-storage and extend the @app/supabase
 * client factory to accept an `auth.storage` option.
 */
export const supabase: BackendClientType = createSupabaseClient({
  anonKey,
  url
})
