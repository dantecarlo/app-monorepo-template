#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion of check 42 of verify-security-static: every Sentry client scrubs
// what it sends. Each case plants one file, the wired client or the wired one
// with one thing wrong. Every broken one still spells scrubPII and beforeSend,
// so only reading the code tells them apart. The clean cases must fire
// nothing.
//
// Usage:
//   node --test scripts/verify-security-static.sentry.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'

import { registerCases } from './gate/cases.mjs'
import { findScrubGaps } from './sentry-scrub.detect.mjs'
import { SENTRY_WEB_PACKAGE } from './verify-security-static.constant.mjs'

const APP_DIR = 'apps/web'
const CLIENT_PATH = 'apps/web/sentry.client.config.ts'
const HOOKS_PATH = 'apps/web/src/lib/observability/sentryHooks.helper.ts'

const SEND = 'beforeSend: (event) => scrubPII({ input: event }),'
const BREADCRUMB =
  'beforeBreadcrumb: (breadcrumb) => scrubPII({ input: breadcrumb }),'

const WIRED_CLIENT = `import { scrubPII } from '@app/core'
import * as Sentry from '${SENTRY_WEB_PACKAGE}'

Sentry.init({
  ${BREADCRUMB}
  ${SEND}
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN
})
`

// The app with the wired client, each `[from, to]` of `edits` applied to it, and
// the other files it may import.
const contextOf = ({ edits = [], files = {} }) => {
  const tree = {
    ...files,
    [CLIENT_PATH]: edits.reduce((text, [from, to]) => {
      assert.ok(text.includes(from), `no ${from}`)
      return text.replace(from, () => to)
    }, WIRED_CLIENT)
  }
  return {
    appDir: APP_DIR,
    path: CLIENT_PATH,
    readText: ({ path }) => tree[path] ?? null
  }
}

const sentryCase = ({ expected, name, ...planted }) => ({
  context: () => contextOf(planted),
  expected,
  name: `#42 ${name}`
})

export const gate = { run: ({ ...context }) => findScrubGaps(context) ?? [] }

export const cases = [
  {
    context: () => contextOf({}),
    expected: 0,
    name: '#42 stays quiet for a client that scrubs events and breadcrumbs'
  },
  sentryCase({
    edits: [
      ['import * as Sentry', 'import { init as startSentry }'],
      ['Sentry.init(', 'startSentry(']
    ],
    expected: 0,
    name: 'reads an init imported by name'
  }),
  sentryCase({
    edits: [
      [SEND, 'beforeSend(event) {\n    if (event.isNoise) return null\n    return scrubPII({ input: event })\n  },']
    ],
    expected: 0,
    name: 'reads a method that drops an event or scrubs it'
  }),
  sentryCase({
    edits: [
      ["from '@app/core'\n", "from '@app/core'\nimport { scrubEvent } from '@/lib/observability/sentryHooks.helper'\n"],
      [SEND, 'beforeSend: scrubEvent,']
    ],
    expected: 0,
    files: {
      [HOOKS_PATH]: "import { scrubPII } from '@app/core'\nexport const scrubEvent = (event) => scrubPII({ input: event })\n"
    },
    name: 'follows a hook the app exports from another file'
  }),
  sentryCase({
    edits: [[SEND, `// ${SEND}`]],
    expected: 1,
    name: 'fires on a scrub left only in a comment'
  }),
  sentryCase({
    edits: [[SEND, 'beforeSend: (event) => event, // scrubPII']],
    expected: 1,
    name: 'fires on a hook that hands the event back whole'
  }),
  sentryCase({
    edits: [
      [SEND, 'beforeSend: (event) => {\n    scrubPII({ input: event })\n    return event\n  },']
    ],
    expected: 1,
    name: 'fires on a scrub whose result is dropped'
  }),
  sentryCase({
    edits: [
      [SEND, 'beforeSend: (event) => {\n    if (event.level === "fatal") return event\n    return scrubPII({ input: event })\n  },']
    ],
    expected: 1,
    name: 'fires on a hook that scrubs only some events'
  }),
  sentryCase({
    edits: [[SEND, 'beforeSend: (event) => ({ ...scrubPII({ input: event }), user: event.user }),']],
    expected: 1,
    name: 'fires on a hook that adds to what the scrub returned'
  }),
  sentryCase({
    edits: [[SEND, 'integrations: { beforeSend: (event) => scrubPII({ input: event }) },']],
    expected: 1,
    name: 'fires on a scrub written in another object'
  }),
  sentryCase({
    edits: [['  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN', '  ...options']],
    expected: 2,
    name: 'fires on a spread after the hooks, which may replace them'
  }),
  sentryCase({
    edits: [["import { scrubPII } from '@app/core'", 'const scrubPII = ({ input }) => input']],
    expected: 2,
    name: 'fires on a scrub the file makes up'
  }),
  sentryCase({
    edits: [[BREADCRUMB, '']],
    expected: 1,
    name: 'fires on breadcrumbs left whole'
  }),
  sentryCase({
    edits: [['Sentry.init({', 'Sentry.init(readOptions())\nSentry.init({']],
    expected: 1,
    name: 'fires on options it cannot follow, beside a client that scrubs'
  })
]

registerCases({
  cases,
  checks: [
    {
      name: '#42 answers null for a file that starts no Sentry client',
      run: () => {
        const gapsIn = ({ text }) =>
          findScrubGaps({
            appDir: APP_DIR,
            path: CLIENT_PATH,
            readText: () => text
          })
        assert.equal(
          gapsIn({
            text: `import * as Sentry from '${SENTRY_WEB_PACKAGE}'\nSentry.captureException(error)\n`
          }),
          null
        )
        assert.equal(gapsIn({ text: `// Sentry.init({}) of '${SENTRY_WEB_PACKAGE}'\n` }), null)
      }
    }
  ],
  gate,
  meta: import.meta
})
