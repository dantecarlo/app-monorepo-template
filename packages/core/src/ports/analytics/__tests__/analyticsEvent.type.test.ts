import { typeErrorsOf } from '@app/tooling/type-errors'
import { beforeAll, expect, test } from 'vitest'

import { AnalyticsEventEnum } from '#src/ports/analytics/analyticsEvent.type'

// object_action: lower-case words joined by underscores.
const SNAKE_CASE = /^[a-z]+(?:_[a-z0-9]+)+$/u

// The compiler reads the package once for every snippet of this file.
const COMPILE_TIMEOUT_MS = 60_000

// The package root, five steps up from this test file, whose tsconfig the
// snippets compile under.
const PACKAGE_FROM_TEST = '../../../../..'

const PRELUDE = [
  "import { AnalyticsEventEnum, createNoopAnalytics } from '#src/index'",
  'const port = createNoopAnalytics()'
].join('\n')

const SNIPPETS = {
  listed: `${PRELUDE}
port.track({ event: AnalyticsEventEnum.SCREEN_VIEWED, properties: { screen: '/home' } })`,
  outside: `${PRELUDE}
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
  expect(Object.values(AnalyticsEventEnum).sort()).toEqual([
    'control_pressed',
    'screen_viewed'
  ])
  for (const value of Object.values(AnalyticsEventEnum)) {
    expect(value).toMatch(SNAKE_CASE)
  }
})
