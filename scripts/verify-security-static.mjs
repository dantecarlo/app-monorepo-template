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
// CHECK 40 — apps/web/src/middleware.ts calls originGuard.assertTrustedOrigin.
//   This asserts the origin-lock seam is wired (checking header vs CF_ORIGIN_SECRET).
//
// CHECK 41 — apps/web/next.config.ts declares the minimum required security
//   headers: X-Frame-Options, X-Content-Type-Options, Referrer-Policy,
//   Permissions-Policy.
//
// CHECK 42 (partial) — while @sentry/nextjs is a web dependency (the optional
//   `sentry` capability, decision 53), sentry.client.config.ts AND
//   sentry.server.config.ts wire scrubPII at the beforeSend hook. A project
//   whose /init dropped Sentry has no Sentry config to check.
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

import { judgeRouteCache } from './route-cache.detect.mjs'
import {
  REPO_ROOT,
  WEB_APP_DIR,
  CHECK_IDS,
  MIDDLEWARE_PATH,
  NEXT_CONFIG_PATH,
  PUBLIC_PREFIXES,
  SENTRY_FILES,
  SKIPPED_DIRS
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
// CHECK 40 — middleware wires originGuard.assertTrustedOrigin
// ---------------------------------------------------------------------------

if (!exists({ path: MIDDLEWARE_PATH })) {
  fail({
    check: '40',
    detail: 'File not found — origin-lock middleware is missing',
    file: MIDDLEWARE_PATH
  })
} else {
  const text = readText({ path: MIDDLEWARE_PATH })
  const hasOriginGuardImport = /originGuard/.test(text)
  const hasAssertCall = /assertTrustedOrigin/.test(text)
  const has403Response = /403/.test(text)
  if (hasOriginGuardImport && hasAssertCall && has403Response) {
    pass({
      check: '40',
      detail:
        'middleware.ts wires originGuard.assertTrustedOrigin and returns 403 on failure'
    })
  } else {
    if (!hasOriginGuardImport) {
      fail({
        check: '40',
        detail: 'Does not import originGuard',
        file: MIDDLEWARE_PATH
      })
    }
    if (!hasAssertCall) {
      fail({
        check: '40',
        detail: 'Does not call assertTrustedOrigin',
        file: MIDDLEWARE_PATH
      })
    }
    if (!has403Response) {
      fail({
        check: '40',
        detail: 'Does not return 403 for untrusted requests',
        file: MIDDLEWARE_PATH
      })
    }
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
  const text = readText({ path: NEXT_CONFIG_PATH })
  const REQUIRED_HEADERS = [
    'X-Frame-Options',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Permissions-Policy'
  ]
  const missingHeaders = REQUIRED_HEADERS.filter(
    (header) => !text.includes(header)
  )
  missingHeaders.forEach((header) =>
    fail({
      check: '41',
      detail: `Required security header missing: ${header}`,
      file: NEXT_CONFIG_PATH
    })
  )
  if (missingHeaders.length === 0) {
    pass({
      check: '41',
      detail: `All ${REQUIRED_HEADERS.length} required security headers present in next.config.ts`
    })
  }
}

// ---------------------------------------------------------------------------
// CHECK 42 (partial) — scrubPII at Sentry beforeSend
// ---------------------------------------------------------------------------

const webDependencies = (() => {
  try {
    const manifest = JSON.parse(
      readText({ path: 'apps/web/package.json' }) ?? '{}'
    )
    return { ...manifest.dependencies, ...manifest.devDependencies }
  } catch {
    return {}
  }
})()
const sentryInstalled = '@sentry/nextjs' in webDependencies

const checkSentryFile = ({ file }) => {
  if (!exists({ path: file })) {
    fail({ check: '42', detail: 'Sentry config file not found', file })
    return
  }
  const text = readText({ path: file })
  const hasScrubPIIImport = /scrubPII/.test(text)
  const hasBeforeSend = /beforeSend/.test(text)
  const hasBeforeSendWithScrub = /beforeSend[^}]*scrubPII/.test(text.replace(/\n/g, ' '))
  if (hasScrubPIIImport && hasBeforeSend && hasBeforeSendWithScrub) {
    pass({
      check: '42',
      detail: `${file}: scrubPII is wired at beforeSend`
    })
  } else {
    if (!hasScrubPIIImport) {
      fail({ check: '42', detail: 'scrubPII is not imported', file })
    }
    if (!hasBeforeSend) {
      fail({
        check: '42',
        detail: 'beforeSend hook is missing from Sentry.init()',
        file
      })
    }
    if (hasScrubPIIImport && hasBeforeSend && !hasBeforeSendWithScrub) {
      fail({
        check: '42',
        detail: 'beforeSend does not call scrubPII',
        file
      })
    }
  }
}

if (sentryInstalled) {
  SENTRY_FILES.forEach((file) => checkSentryFile({ file }))
} else {
  pass({
    check: '42',
    detail:
      'Sentry is not installed (@sentry/nextjs is no web dependency): no Sentry config to check'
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
