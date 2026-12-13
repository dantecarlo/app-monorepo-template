import { typeErrorsOf } from '@app/tooling/type-errors'
import { beforeAll, expect, test } from 'vitest'

import { ANALYTICS_EVENT_ENUM } from '#src/ports/analytics/analyticsEvent.constant'

// object_action: lower-case words joined by underscores.
const SNAKE_CASE = /^[a-z]+(?:_[a-z0-9]+)+$/u

// The compiler reads the package once for every snippet of this file.
const COMPILE_TIMEOUT_MS = 60_000

// The package root, five steps up from this test file, whose tsconfig the
// snippets compile under.
const PACKAGE_FROM_TEST = '../../../../..'

const prelude = [
  "import { ANALYTICS_EVENT_ENUM, createNoopAnalytics } from '#src/index'",
  'const port = createNoopAnalytics()'
].join('\n')

const SNIPPETS = {
  listed: `${prelude}
port.track({ event: ANALYTICS_EVENT_ENUM.SCREEN_VIEWED, properties: { screen: '/home' } })`,
  outside: `${prelude}
port.track({ event: 'payment_seen', properties: { screen: '/home' } })`
}

const errors: Record<string, string[]> = {}

beforeAll(() => {
  Object.assign(
    errors,
    typeErrorsOf({
      packageDir: `${expect.getState().testPath}/${PACKAGE_FROM_TEST}`,
      snippets: SNIPPETS
    })
  )
}, COMPILE_TIMEOUT_MS)

test('an event outside the closed list does not compile', () => {
  expect(errors.listed).toEqual([])
  expect(errors.outside?.join('\n')).toContain('"payment_seen"')
})

test('every event name is snake_case', () => {
  expect(Object.values(ANALYTICS_EVENT_ENUM).sort()).toEqual([
    'control_pressed',
    'screen_viewed'
  ])
  Object.values(ANALYTICS_EVENT_ENUM).forEach((value) => {
    expect(value).toMatch(SNAKE_CASE)
  })
})
