import { typeErrorsOf } from '@app/tooling/type-errors'
import { beforeAll, expect, expectTypeOf, test } from 'vitest'

import type { AnalyticsEventType } from '#src/ports/analytics/analyticsEvent.type'
import type {
  AnalyticsEventWithoutPropertiesType,
  AnalyticsPropertiesMapType
} from '#src/ports/analytics/analyticsProperties.type'

// The compiler reads the package once for every snippet of this file.
const COMPILE_TIMEOUT_MS = 60_000

// The package root, five steps up from this test file, whose tsconfig the
// snippets compile under.
const PACKAGE_FROM_TEST = '../../../../..'

const PRELUDE = [
  "import { AnalyticsEventEnum, createNoopAnalytics, type IAnalyticsPort } from '#src/index'",
  "type ControlIdType = 'home.open_settings' | 'login.submit'",
  'const port: IAnalyticsPort = createNoopAnalytics()',
  'const listed = createNoopAnalytics<ControlIdType>()'
].join('\n')

const SNIPPETS = {
  controlPressed: `${PRELUDE}
listed.track({ event: AnalyticsEventEnum.CONTROL_PRESSED, properties: { control_id: 'login.submit', screen: '/login' } })`,
  extraKey: `${PRELUDE}
port.track({ event: AnalyticsEventEnum.SCREEN_VIEWED, properties: { email: 'a@b.c', screen: '/home' } })`,
  label: `${PRELUDE}
listed.track({ event: AnalyticsEventEnum.CONTROL_PRESSED, properties: { control_id: 'login.submit', label: 'Sign in', screen: '/login' } })`,
  missingScreen: `${PRELUDE}
listed.track({ event: AnalyticsEventEnum.CONTROL_PRESSED, properties: { control_id: 'login.submit' } })`,
  noList: `${PRELUDE}
port.track({ event: AnalyticsEventEnum.CONTROL_PRESSED, properties: { control_id: 'login.submit', screen: '/login' } })`,
  outsideList: `${PRELUDE}
listed.track({ event: AnalyticsEventEnum.CONTROL_PRESSED, properties: { control_id: 'web.not_listed', screen: '/login' } })`,
  screenViewed: `${PRELUDE}
port.track({ event: AnalyticsEventEnum.SCREEN_VIEWED, properties: { screen: '/items/:id' } })`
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

const messagesOf = ({ name }: { name: keyof typeof SNIPPETS }): string =>
  (errors[name] ?? []).join('\n')

test('the shapes the template declares compile', () => {
  expect(errors.controlPressed).toEqual([])
  expect(errors.screenViewed).toEqual([])
})

test('a property the event does not declare does not compile', () => {
  expect(messagesOf({ name: 'extraKey' })).toContain("'email'")
  expect(messagesOf({ name: 'label' })).toContain("'label'")
})

test('a required property left out does not compile', () => {
  expect(messagesOf({ name: 'missingScreen' })).toContain("'screen'")
})

test('control_pressed takes only a control id of the list the port was given', () => {
  expect(messagesOf({ name: 'outsideList' })).toContain('"web.not_listed"')
  // A port given no list types its control id as `never`.
  expect(messagesOf({ name: 'noList' })).toContain("type 'never'")
})

test('every event has an entry in the property map, and every event of the template takes properties', () => {
  expectTypeOf<
    keyof AnalyticsPropertiesMapType<never>
  >().toEqualTypeOf<AnalyticsEventType>()
  expectTypeOf<AnalyticsEventWithoutPropertiesType>().toBeNever()
})
