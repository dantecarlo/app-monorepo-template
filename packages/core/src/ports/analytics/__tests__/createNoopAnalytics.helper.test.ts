import { expect, test } from 'vitest'

import { AnalyticsEventEnum } from '#src/ports/analytics/analyticsEvent.type'
import { createNoopAnalytics } from '#src/ports/analytics/createNoopAnalytics.helper'

test('the noop port accepts an event of the closed list and sends nothing', () => {
  const adapter = createNoopAnalytics()
  expect(
    adapter.track({
      event: AnalyticsEventEnum.SCREEN_VIEWED,
      properties: { screen: '/home' }
    })
  ).toBeUndefined()
})

test('the noop port accepts control_pressed for the list it was given', () => {
  const adapter = createNoopAnalytics<'home.open_settings'>()
  expect(() =>
    adapter.track({
      event: AnalyticsEventEnum.CONTROL_PRESSED,
      properties: { control_id: 'home.open_settings', screen: '/home' }
    })
  ).not.toThrow()
})
