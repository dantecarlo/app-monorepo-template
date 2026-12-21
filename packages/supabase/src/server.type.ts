// The cookie store an SSR runtime hands the server client, in the project's
// own terms: a caller names no @supabase/ssr type, and the adapter turns it
// into the SDK's cookie methods.

/** The attributes a cookie the client writes may carry. */
export interface IServerCookieOptions {
  domain?: string
  expires?: Date
  httpOnly?: boolean
  maxAge?: number
  partitioned?: boolean
  path?: string
  priority?: 'high' | 'low' | 'medium'
  sameSite?: 'lax' | 'none' | 'strict' | boolean
  secure?: boolean
}

/** A cookie the request holds. */
export interface IServerCookie {
  name: string
  value: string
}

/** A cookie the client writes to the response, after a refresh or a sign-in. */
export interface IServerCookieToSet extends IServerCookie {
  options: IServerCookieOptions
}

export interface ISetServerCookiesParams {
  cookies: IServerCookieToSet[]
  /**
   * The headers the response must carry with the cookies, such as
   * `Cache-Control: private, no-store`, so no cache serves one user's session
   * to another.
   */
  headers: Record<string, string>
}

export interface IServerCookieStore {
  getAll: () => IServerCookie[]
  setAll: ({ cookies }: ISetServerCookiesParams) => void
}

export interface ICreateSupabaseServerClientParams {
  anonKey: string
  cookies: IServerCookieStore
  url: string
}
