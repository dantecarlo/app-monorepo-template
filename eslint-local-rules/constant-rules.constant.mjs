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

// A route file of a framework router, where the framework reads a constant by
// its name (the owner's decision 9): Next.js and Expo Router under src/app/,
// and the Next.js middleware or proxy.
export const ROUTE_FILE =
  /(?:^|\/)src\/(?:app\/|(?:middleware|proxy)\.[cm]?[jt]sx?$)/u

// The names a framework reads from a route file: Next's route segment config,
// its metadata, its route handlers by HTTP method, its middleware and its
// generators, and Expo Router's settings. Their spelling and their
// signatures are the framework's.
export const FRAMEWORK_NAMES = new Set([
  'DELETE',
  'GET',
  'HEAD',
  'OPTIONS',
  'PATCH',
  'POST',
  'PUT',
  'config',
  'dynamic',
  'dynamicParams',
  'experimental_ppr',
  'fetchCache',
  'generateMetadata',
  'generateStaticParams',
  'generateViewport',
  'maxDuration',
  'metadata',
  'middleware',
  'preferredRegion',
  'proxy',
  'revalidate',
  'runtime',
  'unstable_settings',
  'viewport'
])

export const SCRIPT_EXTENSION = /\.[cm]?js$/u

export const CAMEL_OR_PASCAL = /^[A-Za-z][A-Za-z0-9]*$/u
