#!/usr/bin/env node
// ---------------------------------------------------------------------------
// docs/analytics.md is the standard every product event follows, and its
// § Events lists every event of the closed list in packages/core. These tests
// hold the two together: an event added to AnalyticsEventEnum without its
// row fails, and so does a section of the standard that goes missing.
//
// Usage:
//   node --test scripts/analytics-standard.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const STANDARD_PATH = join(REPO_ROOT, 'docs', 'analytics.md')
const EVENTS_PATH = join(
  REPO_ROOT,
  'packages/core/src/ports/analytics/analyticsEvent.type.ts'
)

const EVENTS_HEADING = '## Events'

const REQUIRED_SECTIONS = [
  '## Tiers',
  '## Naming',
  '## Origin',
  '## Enforcement',
  '## Privacy',
  '## Volume',
  EVENTS_HEADING,
  '## Adding an event',
  '## Queries'
]

const LINE_END = /\r?\n/u

// The body of the closed list, and each of its values.
const ENUM_BODY =
  /export const AnalyticsEventEnum = \{(?<body>[\s\S]*?)\} as const/u
const ENUM_VALUE = /^\s+[A-Z][A-Z0-9_]*: '(?<value>[a-z0-9_]+)',?$/gmu

// The text of a section, from its heading to the next one of its level.
const sectionOf = ({ document, heading }) => {
  const lines = document.split(LINE_END)
  const start = lines.indexOf(heading)
  if (start < 0) return ''
  const end = lines.findIndex(
    (line, index) => index > start && line.startsWith('## ')
  )
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n')
}

const eventsOf = ({ source }) => {
  const body = ENUM_BODY.exec(source)?.groups?.body ?? ''
  return [...body.matchAll(ENUM_VALUE)].map(({ groups }) => groups.value)
}

// The events of the list with no row in § Events: a row names its event in
// backticks in its first cell.
const missingEvents = ({ document, events }) => {
  const rows = sectionOf({ document, heading: EVENTS_HEADING })
  return events.filter((event) => !rows.includes(`| \`${event}\` |`))
}

const missingSections = ({ document }) => {
  const lines = document.split(LINE_END)
  return REQUIRED_SECTIONS.filter((heading) => !lines.includes(heading))
}

const STANDARD = readFileSync(STANDARD_PATH, 'utf8')
const EVENTS = eventsOf({ source: readFileSync(EVENTS_PATH, 'utf8') })

const FIXTURE = [
  '# Standard',
  '',
  EVENTS_HEADING,
  '',
  '| `screen_viewed` | 2 | a screen is shown | `screen` |',
  '',
  '## Adding an event',
  '',
  'Mentions `control_pressed` outside the table.',
  ''
].join('\r\n')

test('every event of the closed list is listed in docs/analytics.md', () => {
  assert.deepEqual(EVENTS, ['control_pressed', 'screen_viewed'])
  assert.deepEqual(
    missingEvents({ document: STANDARD, events: EVENTS }),
    []
  )
  assert.deepEqual(missingSections({ document: STANDARD }), [])
})

test('an event of the closed list missing from the document is named', () => {
  assert.deepEqual(
    missingEvents({
      document: FIXTURE,
      events: ['control_pressed', 'screen_viewed']
    }),
    ['control_pressed']
  )
})

test('a section of the standard missing from the document is named', () => {
  assert.deepEqual(
    missingSections({
      document: STANDARD.replace(/\r?\n## Volume\r?\n/u, '\n')
    }),
    ['## Volume']
  )
})

test('the closed list is read from its source, whatever it holds', () => {
  const source = [
    'export const AnalyticsEventEnum = {',
    '  /** A doc comment. */',
    "  ORDER_PLACED: 'order_placed',",
    "  SIGNUP_COMPLETED: 'signup_completed'",
    '} as const'
  ].join('\n')

  assert.deepEqual(eventsOf({ source }), [
    'order_placed',
    'signup_completed'
  ])
})
