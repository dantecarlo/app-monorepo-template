#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion of checks 40 and 46 of verify-security-static.
//
// #46, every route handler of a next app declares its cache: each case plants
// one route beside a clean tree, whose one route reads nothing of the request
// and declares force-static, and states how many findings #46 owes it.
//
// #40, the middleware answers 403 to an untrusted request before anything
// else returns: each case plants one middleware, the wired one or the wired
// one with one thing wrong. Every broken one still spells originGuard,
// assertTrustedOrigin and 403, so only reading the code tells them apart.
//
// The clean cases must fire nothing: without them a check could reject
// everything and still pass here.
//
// Usage:
//   node --test scripts/verify-security-static.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { registerCases } from './gate/cases.mjs'
import { findOriginLockGaps } from './origin-lock.detect.mjs'
import { judgeRouteCache } from './route-cache.detect.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP_DIR = 'apps/web'

const STATIC_ROUTE = `export const dynamic = 'force-static'
export const GET = () => new Response('site')
`

const UNCACHED_ROUTE = `export const GET = async () => new Response('{}')
`

const OPTED_OUT_ROUTE = `export const dynamic = 'force-dynamic'
export const GET = async () => new Response('{}')
`

const NO_STORE_ROUTE = `const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }
export const POST = async (request) =>
  Response.json(await request.json(), { headers: NO_STORE_HEADERS })
`

const COOKIE_ROUTE_STATIC = `import { cookies } from 'next/headers'
export const dynamic = 'force-static'
export const GET = async () => Response.json((await cookies()).getAll())
`

const REQUEST_ROUTE_STATIC = `export const dynamic = 'force-static'
export const GET = (request) => new Response(request.url)
`

const FUNCTION_ROUTE_STATIC = `export const dynamic = 'force-static'
export async function GET(request) {
  return new Response(request.url)
}
`

const SESSION_ADAPTER_PATH = 'apps/web/src/lib/supabase/server.adapter.ts'
const SESSION_ADAPTER = `import { cookies } from 'next/headers'
export const readSession = async () => (await cookies()).getAll()
`

const SESSION_ROUTE_STATIC = `import { readSession } from '@/lib/supabase/server.adapter'
export const dynamic = 'force-static'
export const GET = async () => Response.json(await readSession())
`

const RELATIVE_SESSION_ROUTE_STATIC = `import { readSession } from '../../../lib/supabase/server.adapter'
export const dynamic = 'force-static'
export const GET = async () => Response.json(await readSession())
`

const TYPE_ONLY_ROUTE_STATIC = `import type { cookies } from 'next/headers'
export const dynamic = 'force-static'
export const GET = () => new Response('site')
`

const INLINE_TYPE_ROUTE_STATIC = `import { type cookies } from 'next/headers'
export const dynamic = 'force-static'
export const GET = () => new Response('site')
`

const STAR_REEXPORT_ROUTE_STATIC = `export const dynamic = 'force-static'
export * from '@/lib/handlers/me.helper'
`

const PUBLIC_CACHE_ROUTE = `export const GET = () =>
  new Response('{}', { headers: { 'Cache-Control': 'public, max-age=60' } })
`

const REEXPORT_ROUTE_STATIC = `export const dynamic = 'force-static'
export { GET } from '@/lib/handlers/me.helper'
`

const NO_STORE_IN_COMMENT_ROUTE = `// Cache-Control: no-store
export const GET = () => new Response('{}')
`

const NO_STORE_SET_ROUTE = `export const GET = (request) => {
  const response = new Response(request.url)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
`

const STATIC_ROUTE_PATH = 'apps/web/src/app/llms.txt/route.ts'
const CALLBACK_ROUTE_PATH = 'apps/web/src/app/auth/callback/route.ts'
const API_ROUTE_PATH = 'apps/web/src/app/api/turnstile/verify/route.ts'

const CLEAN_TREE = {
  [STATIC_ROUTE_PATH]: STATIC_ROUTE,
  'apps/web/src/app/auth/callback/__tests__/route.test.ts': UNCACHED_ROUTE,
  'apps/web/src/app/page.tsx': UNCACHED_ROUTE
}

const CACHE_CONSTANT_PATH = 'apps/web/src/lib/cache/cacheHeaders.constant.ts'

const CACHE_CONSTANTS = `export const CACHE_HEADER = 'Cache-Control'
export const NO_STORE = 'no-store'
export const NO_STORE_HEADERS = { [CACHE_HEADER]: NO_STORE } as const
export const PUBLIC_HEADERS = { 'Cache-Control': 'public, max-age=60' }
`

// A route that answers with `code`, its headers kept in a constant file.
const routeReturning = ({ code }) => `import {
  CACHE_HEADER,
  MISSING_HEADERS,
  NO_STORE,
  NO_STORE_HEADERS,
  PUBLIC_HEADERS
} from '@/lib/cache/cacheHeaders.constant'
export const GET = (request) => ${code}
`

// The context #46 reads: every file of the app, and its text.
const contextOf = ({ overrides = {} }) => {
  const tree = Object.fromEntries(
    Object.entries({ ...CLEAN_TREE, ...overrides }).filter(
      ([, text]) => text !== null
    )
  )
  return {
    appDir: APP_DIR,
    files: Object.keys(tree),
    readText: ({ path }) => tree[path] ?? null
  }
}

// One route planted beside the clean tree's static one, and what #46 owes it.
const routeCase = ({ expected, files, name }) => ({
  context: () => contextOf({ overrides: files }),
  expected,
  name
})

const MIDDLEWARE_PATH = 'apps/web/src/middleware.ts'
const PROXY_PATH = 'apps/web/src/proxy.ts'
const STATUS_PATH = 'apps/web/src/lib/origin-guard/originGuard.constant.ts'

const WIRED_MIDDLEWARE = `import { NextResponse } from 'next/server'
import { originGuard } from '@/lib/origin-guard/originGuard.adapter'
export const middleware = (request) => {
  const { trusted } = originGuard.assertTrustedOrigin({ headers: request.headers })
  if (!trusted) {
    return new NextResponse(null, { status: 403 })
  }
  return NextResponse.next()
}
`

// The wired middleware with each `[from, to]` of `edits` applied, and the
// other files of the app it may import.
const originCase = ({
  edits = [],
  expected,
  files = {},
  name,
  path: entryPath = MIDDLEWARE_PATH
}) => ({
  context: () => {
    const tree = {
      ...files,
      [entryPath]: edits.reduce((text, [from, to]) => {
        assert.ok(text.includes(from), `${name}: no ${from}`)
        return text.replace(from, () => to)
      }, WIRED_MIDDLEWARE)
    }
    return {
      appDir: APP_DIR,
      originLock: entryPath,
      readText: ({ path }) => tree[path] ?? null
    }
  },
  expected,
  name: `#40 ${name}`
})

const STATUS_403 = 'status: 403'
const REFUSAL = 'return new NextResponse(null, { status: 403 })'
const GUARD_READ =
  'const { trusted } = originGuard.assertTrustedOrigin({ headers: request.headers })'
const IMPORT_END = "originGuard.adapter'\n"

const importing = ({ name }) => [
  IMPORT_END,
  `${IMPORT_END}import { ${name} } from '@/lib/origin-guard/originGuard.constant'\n`
]

export const gate = {
  run: ({ originLock, ...context }) =>
    originLock === undefined
      ? judgeRouteCache(context).failures
      : findOriginLockGaps({ ...context, path: originLock })
}

export const cases = [
  originCase({
    expected: 0,
    name: 'stays quiet for a middleware that answers 403 to an untrusted request'
  }),
  originCase({
    edits: [['export const middleware', 'export const proxy']],
    expected: 0,
    name: 'reads the entry of a proxy.ts, which Next.js runs by that name',
    path: PROXY_PATH
  }),
  originCase({
    edits: [['export const middleware', 'export const proxy']],
    expected: 1,
    name: 'fires on a guarded function Next.js does not run from this file'
  }),
  originCase({
    edits: [
      ['export const middleware', 'export default () => NextResponse.next()\nexport const middleware']
    ],
    expected: 0,
    name: 'reads the named entry, which Next.js runs before a default export'
  }),
  originCase({
    edits: [['const { trusted } =', 'const { trusted = true } =']],
    expected: 1,
    name: 'fires on an answer with a default, trusted when the guard says nothing'
  }),
  originCase({
    edits: [
      ['const { trusted } =', 'const { trusted: isTrusted } ='],
      ['if (!trusted)', 'if (!isTrusted)']
    ],
    expected: 0,
    name: 'follows a renamed result'
  }),
  originCase({
    edits: [
      ['const { trusted } =', 'const origin ='],
      ['if (!trusted)', 'if (!origin.trusted)']
    ],
    expected: 0,
    name: 'follows a result kept whole'
  }),
  originCase({
    edits: [[`{\n    ${REFUSAL}\n  }`, REFUSAL]],
    expected: 0,
    name: 'reads a refusal with no braces'
  }),
  originCase({
    edits: [
      ['export const middleware', 'const REFUSED = 403\nexport const middleware'],
      [STATUS_403, 'status: REFUSED']
    ],
    expected: 0,
    name: 'follows a constant of the file'
  }),
  originCase({
    edits: [
      importing({ name: 'UNTRUSTED_STATUS' }),
      [STATUS_403, 'status: UNTRUSTED_STATUS']
    ],
    expected: 0,
    files: { [STATUS_PATH]: 'export const UNTRUSTED_STATUS = 403\n' },
    name: 'follows a constant the app exports from another file'
  }),
  originCase({
    edits: [
      importing({ name: 'STATUS as HTTP' }),
      [STATUS_403, 'status: HTTP.FORBIDDEN']
    ],
    expected: 0,
    files: {
      [STATUS_PATH]: 'export const STATUS = { FORBIDDEN: 403, OK: 200 } as const\n'
    },
    name: 'follows a member of a constant object, imported under another name'
  }),
  originCase({
    edits: [[STATUS_403, 'status: 200 /* 403 */']],
    expected: 1,
    name: 'fires on a refusal that answers 200 beside a comment that says 403'
  }),
  originCase({
    edits: [
      importing({ name: 'UNTRUSTED_STATUS' }),
      [STATUS_403, 'status: UNTRUSTED_STATUS // 403']
    ],
    expected: 1,
    files: { [STATUS_PATH]: 'export const UNTRUSTED_STATUS = 200\n' },
    name: 'fires on an imported constant that is not 403'
  }),
  originCase({
    edits: [
      importing({ name: 'UNTRUSTED_STATUS' }),
      [STATUS_403, 'status: UNTRUSTED_STATUS // 403']
    ],
    expected: 1,
    name: 'fires on a constant it cannot find'
  }),
  originCase({
    edits: [['if (!trusted)', 'if (request.isBlocked)']],
    expected: 1,
    name: 'fires when the result is never tested'
  }),
  originCase({
    edits: [['if (!trusted)', 'if (trusted)']],
    expected: 1,
    name: 'fires when the test is not negated'
  }),
  originCase({
    edits: [['if (!trusted)', "if (!trusted && request.method === 'POST')"]],
    expected: 1,
    name: 'fires when only some untrusted requests are refused'
  }),
  originCase({
    edits: [
      [GUARD_READ, `if (request.isInternal) return NextResponse.next()\n  ${GUARD_READ}`]
    ],
    expected: 1,
    name: 'fires on a request that returns before the guard is read'
  }),
  originCase({
    edits: [
      ['if (!trusted)', 'if (request.isInternal) return NextResponse.next()\n  if (!trusted)']
    ],
    expected: 1,
    name: 'fires on a request that returns between the guard and its test'
  }),
  originCase({
    edits: [
      [REFUSAL, `if (request.isInternal) return NextResponse.next()\n    ${REFUSAL}`]
    ],
    expected: 1,
    name: 'fires on an untrusted request that returns before the refusal'
  }),
  originCase({
    edits: [[REFUSAL, 'log(new NextResponse(null, { status: 403 }))']],
    expected: 1,
    name: 'fires when the untrusted branch does not return'
  }),
  originCase({
    edits: [[STATUS_403, `${STATUS_403}, ...options`]],
    expected: 1,
    name: 'fires on a spread after the status, which may replace it'
  }),
  originCase({
    edits: [[STATUS_403, `${STATUS_403}, ['sta' + 'tus']: 200`]],
    expected: 1,
    name: 'fires on a computed key after the status, which may replace it'
  }),
  originCase({
    edits: [[STATUS_403, `${STATUS_403}, 'status': 200`]],
    expected: 1,
    name: 'fires on a later status, the one that answers'
  }),
  originCase({
    edits: [
      ['const { trusted } =', 'let { trusted } ='],
      ['if (!trusted)', 'trusted = true\n  if (!trusted)']
    ],
    expected: 1,
    name: 'fires on a result that can be replaced after it is read'
  }),
  originCase({
    edits: [[GUARD_READ, `// ${GUARD_READ}\n  const trusted = true`]],
    expected: 1,
    name: 'fires on a guard called only in a comment'
  }),
  originCase({
    edits: [["import { originGuard } from '@/lib/origin-guard/originGuard.adapter'", 'const originGuard = { assertTrustedOrigin: () => ({ trusted: true }) }']],
    expected: 1,
    name: 'fires on a guard the file makes up'
  }),
  originCase({
    edits: [['export const middleware', 'export const config = {}\nconst middleware']],
    expected: 1,
    name: 'fires on a middleware the file does not export'
  }),
  {
    context: () => contextOf({}),
    expected: 0,
    name: '#46 stays quiet for a force-static route that reads nothing of the request'
  },
  routeCase({
    expected: 0,
    files: { [API_ROUTE_PATH]: OPTED_OUT_ROUTE },
    name: '#46 stays quiet for a route that declares force-dynamic'
  }),
  routeCase({
    expected: 0,
    files: { [API_ROUTE_PATH]: NO_STORE_ROUTE },
    name: '#46 stays quiet for a route whose header object holds no-store'
  }),
  routeCase({
    expected: 1,
    files: { [API_ROUTE_PATH]: UNCACHED_ROUTE },
    name: '#46 fires on an api/ route that declares no cache'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: UNCACHED_ROUTE },
    name: '#46 fires on a route outside api/ that declares no cache'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: COOKIE_ROUTE_STATIC },
    name: '#46 refuses force-static on a route that reads cookies'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: REQUEST_ROUTE_STATIC },
    name: '#46 refuses force-static on a route that reads the request'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: FUNCTION_ROUTE_STATIC },
    name: '#46 refuses force-static on a function declaration that reads the request'
  }),
  routeCase({
    expected: 1,
    files: {
      [CALLBACK_ROUTE_PATH]: SESSION_ROUTE_STATIC,
      [SESSION_ADAPTER_PATH]: SESSION_ADAPTER
    },
    name: '#46 refuses force-static on a route that reads the session through an alias import of the app'
  }),
  routeCase({
    expected: 1,
    files: {
      [CALLBACK_ROUTE_PATH]: RELATIVE_SESSION_ROUTE_STATIC,
      [SESSION_ADAPTER_PATH]: SESSION_ADAPTER
    },
    name: '#46 refuses force-static on a route that reads the session through a relative import'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: REEXPORT_ROUTE_STATIC },
    name: '#46 refuses force-static on a handler it cannot read'
  }),
  routeCase({
    expected: 0,
    files: { [CALLBACK_ROUTE_PATH]: TYPE_ONLY_ROUTE_STATIC },
    name: '#46 stays quiet for a force-static route with a type-only import of next/headers'
  }),
  routeCase({
    expected: 0,
    files: { [CALLBACK_ROUTE_PATH]: INLINE_TYPE_ROUTE_STATIC },
    name: '#46 stays quiet for a force-static route whose every import of next/headers is an inline type'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: STAR_REEXPORT_ROUTE_STATIC },
    name: '#46 refuses force-static on a route that re-exports every method of another module'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: PUBLIC_CACHE_ROUTE },
    name: '#46 does not count a Cache-Control header that is not no-store'
  }),
  routeCase({
    expected: 1,
    files: { [CALLBACK_ROUTE_PATH]: NO_STORE_IN_COMMENT_ROUTE },
    name: '#46 does not count a no-store written in a comment'
  }),
  ...[
    {
      code: 'Response.json({}, { headers: NO_STORE_HEADERS })',
      why: 'the headers object'
    },
    {
      code: "Response.json({}, { headers: { ...NO_STORE_HEADERS, 'X-Id': '1' } })",
      why: 'an object spread into the headers'
    },
    {
      code: 'new Response(null, { headers: new Headers(NO_STORE_HEADERS) })',
      why: 'the argument of Headers'
    },
    {
      code: 'Response.json({}, { headers: { [CACHE_HEADER]: NO_STORE } })',
      why: 'the name and the value of a header'
    },
    {
      code: 'withHeader(new Response(), (headers) => headers.set(CACHE_HEADER, NO_STORE))',
      why: 'the name and the value a call sets'
    }
  ].map(({ code, why }) =>
    routeCase({
      expected: 0,
      files: {
        [CACHE_CONSTANT_PATH]: CACHE_CONSTANTS,
        [CALLBACK_ROUTE_PATH]: routeReturning({ code })
      },
      name: `#46 follows a no-store kept in a constant: ${why}`
    })
  ),
  ...[
    {
      code: 'Response.json({}, { headers: PUBLIC_HEADERS })',
      why: 'headers that let a cache keep the answer'
    },
    {
      code: 'Response.json(NO_STORE_HEADERS)',
      why: 'a no-store that is no header of the answer'
    },
    {
      code: 'Response.json({}, { headers: MISSING_HEADERS })',
      why: 'a constant it cannot find'
    }
  ].map(({ code, why }) =>
    routeCase({
      expected: 1,
      files: {
        [CACHE_CONSTANT_PATH]: CACHE_CONSTANTS,
        [CALLBACK_ROUTE_PATH]: routeReturning({ code })
      },
      name: `#46 does not count ${why}`
    })
  ),
  routeCase({
    expected: 0,
    files: { [CALLBACK_ROUTE_PATH]: NO_STORE_SET_ROUTE },
    name: '#46 stays quiet for a request route that sets no-store on its response'
  }),
  routeCase({
    expected: 1,
    files: { 'apps/web/src/app/auth/callback/route.js': UNCACHED_ROUTE },
    name: '#46 judges a route handler written in JavaScript'
  }),
  routeCase({
    expected: 1,
    files: { 'apps/web/app/health/route.ts': OPTED_OUT_ROUTE },
    name: '#46 fails on a route handler outside the folder it judges'
  }),
  routeCase({
    expected: 1,
    files: { 'apps/web/src/pages/api/health.ts': OPTED_OUT_ROUTE },
    name: '#46 fails on a pages-router API route, which it cannot judge'
  }),
  routeCase({
    expected: 0,
    files: {
      'apps/web/src/pages/api/__tests__/health.test.ts': UNCACHED_ROUTE
    },
    name: '#46 does not read a test beside a pages-router API route as a route'
  }),
  {
    context: () => contextOf({ overrides: { [STATIC_ROUTE_PATH]: null } }),
    expected: 1,
    name: '#46 never passes on a tree with no route handler'
  }
]

registerCases({
  cases,
  checks: [
    {
      name: '#46 counts the server routes it found and the ones it judged',
      run: () =>
        assert.deepEqual(
          judgeRouteCache(
            contextOf({
              overrides: {
                [API_ROUTE_PATH]: NO_STORE_ROUTE,
                'apps/web/app/health/route.ts': OPTED_OUT_ROUTE
              }
            })
          ).routes,
          { found: 3, judged: 2 }
        )
    },
    {
      name: '#46 names the route and the reason it refuses',
      run: () => {
        const [finding] = judgeRouteCache(
          contextOf({
            overrides: { [CALLBACK_ROUTE_PATH]: COOKIE_ROUTE_STATIC }
          })
        ).failures
        assert.equal(finding.file, CALLBACK_ROUTE_PATH)
        assert.match(
          finding.detail,
          /force-static' on a route that reads the request/
        )
        assert.match(finding.detail, /imports next\/headers/)
      }
    },
    {
      name: 'the gate prints how many server routes #46 judged',
      run: () => {
        const result = spawnSync(
          process.execPath,
          [join(HERE, 'verify-security-static.mjs')],
          { encoding: 'utf8' }
        )
        assert.match(
          result.stdout,
          /#46 judged \d+ of \d+ server route\(s\)/,
          result.stdout + result.stderr
        )
      }
    }
  ],
  gate,
  meta: import.meta
})
