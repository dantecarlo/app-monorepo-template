// ---------------------------------------------------------------------------
// The file kinds and framework names local/constant-placement and
// local/constant-case read (harness/lint-rules LINT-06, LINT-07).
// ---------------------------------------------------------------------------

// A file that holds constants: a constant file, a style file (the owner's
// decision 2) or a declaration file.
export const CONSTANT_FILE = /\.(?:constant|style)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$/u

// A test, its fixtures and the test infrastructure keep their own constants
// (the owner's decision 3).
export const TEST_FILE =
  /(?:^|\/)(?:__tests__|__mocks__|__fixtures__)\/|(?:^|\/)src\/test\/|\.(?:test|spec)\.[cm]?[jt]sx?$|\.cases\.mjs$/u

// A route handler exports one function per HTTP method.
const HTTP_METHODS = [
  'DELETE',
  'GET',
  'HEAD',
  'OPTIONS',
  'PATCH',
  'POST',
  'PUT'
]

// Next's route segment config: exactly the names its segment config schema
// reads (AppSegmentConfigSchemaKeys), which the literal family's vocabulary
// test holds it equal to, so a name Next adds or drops fails there. Next 16
// removed the route-level `experimental_ppr` for `cacheComponents`.
export const SEGMENT_CONFIG = [
  'dynamic',
  'dynamicParams',
  'fetchCache',
  'maxDuration',
  'preferredRegion',
  'revalidate',
  'runtime',
  'unstable_dynamicStaleTime',
  'unstable_instant'
]

const PAGE_METADATA = [
  'generateMetadata',
  'generateViewport',
  'metadata',
  'viewport'
]

// The names a framework reads from the exports of its route files (the
// owner's decision 9), each in the files it reads them from: Next's pages,
// layouts and not-found pages, its route handlers, its metadata files and its
// middleware or proxy; Expo Router's layouts and API routes. Their spelling
// and their signatures are the framework's.
export const FRAMEWORK_EXPORTS = Object.freeze([
  {
    file: /(?:^|\/)src\/app\/(?:.*\/)?(?:default|layout|page)\.[cm]?[jt]sx?$/u,
    names: [...SEGMENT_CONFIG, ...PAGE_METADATA, 'generateStaticParams']
  },
  {
    file: /(?:^|\/)src\/app\/(?:.*\/)?(?:global-)?not-found\.[cm]?[jt]sx?$/u,
    names: PAGE_METADATA
  },
  {
    file: /(?:^|\/)src\/app\/(?:.*\/)?route\.[cm]?[jt]sx?$/u,
    names: [...HTTP_METHODS, ...SEGMENT_CONFIG, 'generateStaticParams']
  },
  {
    file: /(?:^|\/)src\/app\/(?:.*\/)?(?:apple-icon|icon|manifest|opengraph-image|robots|sitemap|twitter-image)\d*\.[cm]?[jt]sx?$/u,
    names: SEGMENT_CONFIG
  },
  {
    file: /(?:^|\/)src\/(?:middleware|proxy)\.[cm]?[jt]sx?$/u,
    names: ['config', 'middleware', 'proxy']
  },
  {
    file: /(?:^|\/)src\/app\/(?:.*\/)?_layout\.[cm]?[jt]sx?$/u,
    names: ['unstable_settings']
  },
  {
    file: /(?:^|\/)src\/app\/(?:.*\/)?[^/]*\+api\.[cm]?[jt]sx?$/u,
    names: HTTP_METHODS
  }
])

export const SCRIPT_EXTENSION = /\.[cm]?js$/u
