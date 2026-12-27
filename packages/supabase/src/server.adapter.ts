import {
  type CookieMethodsServer,
  createServerClient as createSsrServerClient
} from '@supabase/ssr'

import { toBackendClient } from '#src/backendClient.adapter'
import type { BackendClientType } from '#src/backendClient.type'
import type {
  ICreateSupabaseServerClientParams,
  IServerCookieStore
} from '#src/server.type'
import type { Database } from '#src/types'

// The SDK's cookie methods over the project's cookie store: the SDK hands
// setAll a list, the store takes it as one object.
const toSdkCookies = ({
  cookies
}: {
  cookies: IServerCookieStore
}): CookieMethodsServer => {
  const sdkCookies: CookieMethodsServer = {
    getAll: () => cookies.getAll(),
    setAll: (toSet, headers) => cookies.setAll({ cookies: toSet, headers })
  }
  return sdkCookies
}

/**
 * Server Supabase factory (auth-aware SSR), typed by the Database schema
 * inside this package and handed out as the opaque BackendClientType.
 *
 * Uses @supabase/ssr so the user's session cookie is propagated to RLS in
 * Server Components and Route Handlers. The caller owns the cookie store and
 * passes it in as the project's IServerCookieStore — this keeps the factory
 * framework-agnostic (Next.js supplies `next/headers` cookies, but any SSR
 * runtime can plug in its own getAll/setAll implementation).
 *
 * Example (Next.js App Router):
 *
 *   import { cookies } from 'next/headers'
 *   import { createSupabaseServerClient } from '@app/supabase/server'
 *
 *   const cookieStore = await cookies()
 *   const supabase = createSupabaseServerClient({
 *     anonKey,
 *     cookies: {
 *       getAll: () => cookieStore.getAll(),
 *       setAll: ({ cookies: toSet }) =>
 *         toSet.forEach(({ name, options, value }) =>
 *           cookieStore.set(name, value, options)
 *         )
 *     },
 *     url
 *   })
 */
export const createSupabaseServerClient = ({
  anonKey,
  cookies,
  url
}: ICreateSupabaseServerClientParams): BackendClientType =>
  toBackendClient({
    client: createSsrServerClient<Database>(url, anonKey, {
      cookies: toSdkCookies({ cookies })
    })
  })
