#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion of check 41 of verify-security-static: the next config sets every
// required security header, on every path, to a value that protects. Each case
// plants one config, the complete one or the complete one with one thing
// wrong. Every broken one but the removals still spells the five names, so
// only reading the code tells them apart. The clean cases must fire nothing.
//
// Usage:
//   node --test scripts/verify-security-static.headers.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'

import { registerCases } from './gate/cases.mjs'
import { findHeaderGaps } from './security-headers.detect.mjs'

const APP_DIR = 'apps/web'
const CONFIG_PATH = 'apps/web/next.config.ts'
const HEADERS_PATH = 'apps/web/src/lib/security/securityHeaders.constant.ts'

const FRAME = "{ key: 'X-Frame-Options', value: 'SAMEORIGIN' },"
const SNIFF = "{ key: 'X-Content-Type-Options', value: 'nosniff' },"
const TRANSPORT =
  "{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }"

const LIST = `[
      ${FRAME}
      ${SNIFF}
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=()' },
      ${TRANSPORT}
    ]`

const COMPLETE_CONFIG = `const buildHeaders = async () => [
  {
    headers: ${LIST},
    source: '/:path*'
  },
  {
    headers: [{ key: 'Cache-Control', value: 'public, max-age=60' }],
    source: '/images/:all*'
  }
]

const nextConfig = {
  headers: buildHeaders,
  reactStrictMode: true
}

export default nextConfig
`

// The app with the complete config, each `[from, to]` of `edits` applied to it, and
// the other files it may import.
const contextOf = ({ edits = [], files = {} }) => {
  const tree = {
    ...files,
    [CONFIG_PATH]: edits.reduce((text, [from, to]) => {
      assert.ok(text.includes(from), `no ${from}`)
      return text.replace(from, () => to)
    }, COMPLETE_CONFIG)
  }
  return {
    appDir: APP_DIR,
    path: CONFIG_PATH,
    readText: ({ path }) => tree[path] ?? null
  }
}

const headersCase = ({ expected, name, ...planted }) => ({
  context: () => contextOf(planted),
  expected,
  name: `#41 ${name}`
})

export const gate = { run: ({ ...context }) => findHeaderGaps(context) }

export const cases = [
  {
    context: () => contextOf({}),
    expected: 0,
    name: '#41 stays quiet for a config that sets the five headers on every path'
  },
  headersCase({
    edits: [
      ['const buildHeaders = async () => [', 'const RULES = ['],
      ['headers: buildHeaders', 'async headers() {\n    return RULES\n  }']
    ],
    expected: 0,
    name: 'follows a method that returns a constant'
  }),
  headersCase({
    edits: [
      ['const buildHeaders', "import { SECURITY_HEADERS } from '@/lib/security/securityHeaders.constant'\nconst buildHeaders"],
      [`headers: ${LIST}`, 'headers: SECURITY_HEADERS']
    ],
    expected: 0,
    files: { [HEADERS_PATH]: `export const SECURITY_HEADERS = ${LIST} as const\n` },
    name: 'follows a list the app exports from another file'
  }),
  headersCase({
    edits: [
      ['const buildHeaders', `const BASE = [${FRAME}]\nconst buildHeaders`],
      [FRAME, '...BASE,']
    ].reverse(),
    expected: 0,
    name: 'follows a list spread into the rule'
  }),
  headersCase({
    edits: [["'X-Frame-Options'", "'x-frame-options'"], ["'SAMEORIGIN'", "'deny'"]],
    expected: 0,
    name: 'reads a header name and its value in any letter case'
  }),
  headersCase({
    edits: [[FRAME, `// ${FRAME}`]],
    expected: 1,
    name: 'fires on a header left only in a comment'
  }),
  headersCase({
    edits: [[TRANSPORT, '']],
    expected: 1,
    name: 'fires on a missing Strict-Transport-Security'
  }),
  headersCase({
    edits: [["'X-Frame-Options'", "'X-Frame-Options-Report'"]],
    expected: 1,
    name: 'fires on a longer name that contains the header'
  }),
  headersCase({
    edits: [["value: 'nosniff'", "value: ''"]],
    expected: 1,
    name: 'fires on an empty value'
  }),
  headersCase({
    edits: [["'SAMEORIGIN'", "'ALLOWALL'"]],
    expected: 1,
    name: 'fires on a value that does not protect'
  }),
  headersCase({
    edits: [["'strict-origin-when-cross-origin'", "'unsafe-url'"]],
    expected: 1,
    name: 'fires on a referrer policy that leaks the whole address'
  }),
  headersCase({
    edits: [['max-age=63072000', 'max-age=60']],
    expected: 1,
    name: 'fires on a transport header that lasts a minute'
  }),
  headersCase({
    edits: [["value: 'SAMEORIGIN'", 'value: process.env.FRAME_OPTIONS']],
    expected: 1,
    name: 'fires on a value it cannot follow'
  }),
  headersCase({
    edits: [["source: '/:path*'", "source: '/admin/:path*'"]],
    expected: 5,
    name: 'fires on headers set for a part of the app only'
  }),
  headersCase({
    edits: [["source: '/:path*'", "has: [{ type: 'host', value: 'a.com' }],\n    source: '/:path*'"]],
    expected: 5,
    name: 'fires on headers set for some requests only'
  }),
  headersCase({
    edits: [["value: 'public, max-age=60' }", "value: 'public' }, { key: 'X-Frame-Options', value: 'ALLOWALL' }"]],
    expected: 1,
    name: 'fires on a later rule that undoes a header for some paths'
  }),
  headersCase({
    edits: [['headers: buildHeaders,', '// headers: buildHeaders,']],
    expected: 1,
    name: 'fires on a list no config uses'
  }),
  headersCase({
    edits: [['headers: buildHeaders,', 'headers: loadHeaders(),']],
    expected: 1,
    name: 'fires on headers it cannot follow'
  })
]

registerCases({
  cases,
  checks: [
    {
      name: '#41 names the header, its minimum and where a later rule undoes it',
      run: () => {
        const gapsOf = ({ name }) =>
          gate.run(cases.find((item) => item.name.includes(name)).context())
        assert.deepEqual(gapsOf({ name: 'left only in a comment' }), [
          'Required security header missing on every path: X-Frame-Options'
        ])
        assert.deepEqual(gapsOf({ name: 'does not protect' }), [
          'Security header below its minimum on /:path*: X-Frame-Options takes SAMEORIGIN or DENY'
        ])
        assert.deepEqual(gapsOf({ name: 'undoes a header' }), [
          'Security header below its minimum on /images/:all*: X-Frame-Options takes SAMEORIGIN or DENY'
        ])
      }
    }
  ],
  gate,
  meta: import.meta
})
