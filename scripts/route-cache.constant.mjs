export const ROUTE_HANDLER_FILE_RE = /^route\.[cm]?[jt]sx?$/

export const ROUTES_DIR = 'src/app'

// A server route of a next app, by its path inside the app: an App Router
// handler or a Pages Router API file, with or without src/.
export const APP_HANDLER_RE = /^(src\/)?app\/(.*\/)?route\.[cm]?[jt]sx?$/

export const PAGES_API_RE = /^(src\/)?pages\/api\/.*\.[cm]?[jt]sx?$/

export const TEST_PATH_RE =
  /(^|\/)(__tests__|__mocks__)\/|\.(test|spec)\.[cm]?[jt]sx?$/

export const HTTP_METHODS = [
  'DELETE',
  'GET',
  'HEAD',
  'OPTIONS',
  'PATCH',
  'POST',
  'PUT'
]

export const REQUEST_STATE_MODULE = 'next/headers'

export const CACHE_HEADER = 'cache-control'

export const NO_STORE = 'no-store'

export const HEADER_WRITERS = ['append', 'set']

// Where a response takes its headers: the key of its options, and the class.
export const HEADERS_KEY = 'headers'

export const HEADERS_CLASS = 'Headers'

export const STATIC = 'force-static'

export const DYNAMIC = 'force-dynamic'
