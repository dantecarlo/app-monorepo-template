#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion of check 46 of verify-security-static: every route handler of a
// next app declares its cache. Each case plants one route beside a clean
// tree, whose one route reads nothing of the request and declares
// force-static, and states how many findings #46 owes it. The clean cases
// must fire nothing: without them the check could reject everything and
// still pass here.
//
// Usage:
//   node --test scripts/verify-security-static.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { registerCases } from './gate/cases.mjs'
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

export const gate = {
  run: ({ ...context }) => judgeRouteCache(context).failures
}

export const cases = [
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
