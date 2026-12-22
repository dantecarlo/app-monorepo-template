#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-security-static — deterministic static-analysis security gate.
//
// Checks #39, #40, #41, partial #42, partial #46 of the
// deterministic-validation plan.
//
// CHECK 39 — No secret-shaped keys under NEXT_PUBLIC_ / EXPO_PUBLIC_ in
//   any .env.example file found in the repo. Secret-shaped = name contains
//   _SECRET (e.g. CF_ORIGIN_SECRET, TURNSTILE_SECRET_KEY) or _PASSWORD.
//   Anon keys, DSNs, URLs, site keys, and app env tags are intentionally
//   public and are not flagged.
//
// CHECK 40 — apps/web/src/middleware.ts answers 403 to a request that
//   originGuard.assertTrustedOrigin does not trust, before anything else
//   returns. origin-lock.detect.mjs reads the code: a 403 in a comment counts
//   for nothing. Not read: the matcher, which says which paths reach the
//   middleware, nor what the guard itself decides; their unit tests hold both.
//
// CHECK 41 — apps/web/next.config.ts sets every header of
//   REQUIRED_SECURITY_HEADERS, on every path, to a value that reaches its
//   minimum, and no rule sets one below it. security-headers.detect.mjs reads
//   the code: a name in a comment counts for nothing. Not read: a header set
//   elsewhere (the middleware, a route, the edge), what a list it cannot
//   follow adds, and whether Next.js is handed the config object that sets
//   them.
//
// CHECK 42 (partial) — every Sentry client of apps/ and packages/, found by
//   its `init` call, returns from beforeSend and beforeBreadcrumb only what
//   scrubPII returns, or null. sentry-scrub.detect.mjs reads the code. While
//   @sentry/nextjs is a web dependency (the optional `sentry` capability,
//   decision 53) its three config files exist, and an app that depends on an
//   SDK starts a client. A project whose /init dropped Sentry has none to
//   check. Not read: what scrubPII removes, which its unit test holds,
//   beforeSendTransaction, which only a client that traces needs, and a
//   client built with no `init` call or through another name for it.
//
// CHECK 46 (partial) — every route handler under apps/web/src/app declares
//   its cache: `dynamic = 'force-dynamic'`, a `Cache-Control` / `no-store`
//   response header, or `dynamic = 'force-static'` on a route that reads
//   nothing of the request. A server route of the app outside src/app (a root
//   app/, a pages/api) FAILS as not judged, and so does an app with no route
//   handler at all. route-cache.detect.mjs holds the classifier; the summary
//   line prints how many server routes it judged of how many it found.
//
// Usage:
//   node scripts/verify-security-static.mjs
// ---------------------------------------------------------------------------

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

import { findOriginLockGaps } from './origin-lock.detect.mjs'
import { judgeRouteCache } from './route-cache.detect.mjs'
import { findHeaderGaps } from './security-headers.detect.mjs'
import { SENTRY_SCOPE } from './sentry-scrub.constant.mjs'
import { findScrubGaps } from './sentry-scrub.detect.mjs'
import {
  APPS_ROOT,
  CLIENT_SOURCE,
  REPO_ROOT,
  WEB_APP_DIR,
  CHECK_IDS,
  MIDDLEWARE_PATH,
  NEXT_CONFIG_PATH,
  PUBLIC_PREFIXES,
  SENTRY_FILES,
  SENTRY_WEB_PACKAGE,
  SKIPPED_DIRS,
  TEST_PATH,
  WORKSPACE_ROOTS
} from './verify-security-static.constant.mjs'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// What `read` returns, or null when it throws.
const orNull = ({ read }) => {
  try {
    return read()
  } catch {
    return null
  }
}

const readText = ({ path }) =>
  orNull({ read: () => readFileSync(resolve(REPO_ROOT, path), 'utf8') })

const statOf = ({ path }) =>
  orNull({ read: () => statSync(resolve(REPO_ROOT, path)) })

const exists = ({ path }) => statOf({ path }) !== null

// Every file under `dir` whose name `keeps` accepts, at any depth.
const walkFiles = ({ dir, keeps = () => true }) => {
  const entries =
    orNull({ read: () => readdirSync(resolve(REPO_ROOT, dir)) }) ?? []
  return entries.flatMap((name) => {
    const path = `${dir}/${name}`
    const stat = statOf({ path })
    if (stat === null) return []
    if (stat.isDirectory()) {
      return SKIPPED_DIRS.includes(name)
        ? []
        : walkFiles({ dir: path, keeps })
    }
    return keeps({ name }) ? [path] : []
  })
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const failures = []
const passes = []

const fail = ({ check, detail, file }) =>
  failures.push({ check, detail, file })

const pass = ({ check, detail }) => passes.push({ check, detail })

// ---------------------------------------------------------------------------
// CHECK 39 — secret-shaped keys in NEXT_PUBLIC_ / EXPO_PUBLIC_
// ---------------------------------------------------------------------------

// A var is "secret-shaped" if its name (after the prefix) contains one of
// these patterns. This deliberately excludes _ANON_KEY, _URL, _DSN,
// _SITE_KEY, _APP_ENV — those are intentionally browser-accessible.
const isSecretShaped = ({ name }) => {
  const upper = name.toUpperCase()
  return (
    upper.includes('_SECRET') ||
    upper.includes('_PASSWORD') ||
    upper.includes('SECRET_KEY')
  )
}

// The names an env file assigns, its comments left out.
const namesIn = ({ text }) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => !line.startsWith('#') && line.includes('='))
    .map((line) => line.split('=')[0].trim())

const envExampleFiles = walkFiles({
  dir: '.',
  keeps: ({ name }) => name === '.env.example'
})

const publicSecrets = envExampleFiles.flatMap((file) =>
  namesIn({ text: readText({ path: file }) ?? '' })
    .filter((name) =>
      PUBLIC_PREFIXES.some((prefix) => name.startsWith(prefix))
    )
    .filter((name) => isSecretShaped({ name }))
    .map((name) => ({ file, name }))
)
publicSecrets.forEach(({ file, name }) =>
  fail({
    check: '39',
    detail: `Secret-shaped key in public namespace: ${name}`,
    file
  })
)
if (publicSecrets.length === 0) {
  pass({
    check: '39',
    detail:
      envExampleFiles.length === 0
        ? 'No .env.example files found — nothing to check'
        : `No secret-shaped NEXT_PUBLIC_*/EXPO_PUBLIC_* keys found in ${envExampleFiles.length} .env.example file(s)`
  })
}

// ---------------------------------------------------------------------------
// CHECK 40 — the middleware answers 403 to an untrusted request
// ---------------------------------------------------------------------------

if (!exists({ path: MIDDLEWARE_PATH })) {
  fail({
    check: '40',
    detail: 'File not found — origin-lock middleware is missing',
    file: MIDDLEWARE_PATH
  })
} else {
  const originLockGaps = findOriginLockGaps({
    appDir: WEB_APP_DIR,
    path: MIDDLEWARE_PATH,
    readText
  })
  originLockGaps.forEach((detail) =>
    fail({ check: '40', detail, file: MIDDLEWARE_PATH })
  )
  if (originLockGaps.length === 0) {
    pass({
      check: '40',
      detail:
        'middleware.ts answers 403 to a request originGuard.assertTrustedOrigin does not trust'
    })
  }
}

// ---------------------------------------------------------------------------
// CHECK 41 — required security headers in next.config.ts
// ---------------------------------------------------------------------------

if (!exists({ path: NEXT_CONFIG_PATH })) {
  fail({
    check: '41',
    detail: 'File not found — next.config.ts is missing',
    file: NEXT_CONFIG_PATH
  })
} else {
  const headerGaps = findHeaderGaps({
    appDir: WEB_APP_DIR,
    path: NEXT_CONFIG_PATH,
    readText
  })
  headerGaps.forEach((detail) =>
    fail({ check: '41', detail, file: NEXT_CONFIG_PATH })
  )
  if (headerGaps.length === 0) {
    pass({
      check: '41',
      detail:
        'next.config.ts sets every required security header on every path'
    })
  }
}

// ---------------------------------------------------------------------------
// CHECK 42 (partial) — every Sentry client scrubs what it sends
// ---------------------------------------------------------------------------

// The Sentry SDKs the workspace at `dir` depends on.
const sentryPackagesOf = ({ dir }) => {
  const manifest = JSON.parse(readText({ path: `${dir}/package.json` }) ?? '{}')
  return Object.keys({
    ...manifest.dependencies,
    ...manifest.devDependencies
  }).filter((name) => name.startsWith(SENTRY_SCOPE))
}

// Every Sentry client a workspace starts, found by its code, with what each
// lacks to scrub what it sends.
const sentryClientsOf = ({ dir }) =>
  walkFiles({ dir, keeps: ({ name }) => CLIENT_SOURCE.test(name) })
    .filter((file) => !TEST_PATH.test(file))
    .map((file) => ({
      file,
      gaps: findScrubGaps({ appDir: dir, path: file, readText })
    }))
    .filter(({ gaps }) => gaps !== null)

const workspaces = WORKSPACE_ROOTS.flatMap((dir) =>
  (orNull({ read: () => readdirSync(resolve(REPO_ROOT, dir)) }) ?? []).map(
    (name) => `${dir}/${name}`
  )
).map((dir) => ({
  clients: sentryClientsOf({ dir }),
  dir,
  packages: sentryPackagesOf({ dir })
}))
const sentryClients = workspaces.flatMap(({ clients }) => clients)

workspaces
  .filter(
    ({ clients, dir, packages }) =>
      dir.startsWith(`${APPS_ROOT}/`) &&
      packages.length > 0 &&
      clients.length === 0
  )
  .forEach(({ dir, packages }) =>
    fail({
      check: '42',
      detail: `Depends on ${packages.join(', ')} and starts no Sentry client this check can find`,
      file: dir
    })
  )
if (
  workspaces.some(({ packages }) => packages.includes(SENTRY_WEB_PACKAGE))
) {
  SENTRY_FILES.filter((file) => !exists({ path: file })).forEach((file) =>
    fail({ check: '42', detail: 'Sentry config file not found', file })
  )
}
sentryClients.forEach(({ file, gaps }) => {
  gaps.forEach((detail) => fail({ check: '42', detail, file }))
  if (gaps.length === 0) {
    pass({
      check: '42',
      detail: `${file}: scrubs every event and breadcrumb it sends`
    })
  }
})
if (workspaces.every(({ packages }) => packages.length === 0)) {
  pass({
    check: '42',
    detail: 'Sentry is not installed: no client to check'
  })
}

// ---------------------------------------------------------------------------
// CHECK 46 (partial) — every route handler declares its cache
// ---------------------------------------------------------------------------

const routeCache = judgeRouteCache({
  appDir: WEB_APP_DIR,
  files: walkFiles({ dir: WEB_APP_DIR }),
  readText
})

routeCache.failures.forEach(({ detail, file }) =>
  fail({ check: '46', detail, file })
)
routeCache.passes.forEach(({ detail }) => pass({ check: '46', detail }))

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const failedChecks = Array.from(new Set(failures.map((f) => f.check)))
const passedChecks = CHECK_IDS.filter((id) => !failedChecks.includes(id))

console.log('\nverify-security-static results:')
console.log('─'.repeat(50))

passes.forEach(({ check, detail }) =>
  console.log(`  PASS [#${check}] ${detail}`)
)

if (failures.length > 0) {
  console.error('')
  failures.forEach(({ check, detail, file }) => {
    console.error(`  FAIL [#${check}] ${file}`)
    console.error(`    ${detail}`)
  })
}

console.log('')
console.log(
  `verify-security-static: ${passedChecks.length}/${CHECK_IDS.length} checks passed, ` +
    `${failures.length} violation(s) found; ` +
    `#46 judged ${routeCache.routes.judged} of ${routeCache.routes.found} server route(s).`
)

if (failures.length > 0) {
  process.exit(1)
}
process.exit(0)
