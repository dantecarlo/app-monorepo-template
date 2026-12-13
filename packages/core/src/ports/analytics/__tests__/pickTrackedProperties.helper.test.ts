import { expect, test } from 'vitest'

import { ANALYTICS_EVENT_ENUM } from '#src/ports/analytics/analyticsEvent.constant'
import { pickTrackedProperties } from '#src/ports/analytics/pickTrackedProperties.helper'

// A pre-built object reaches `track` without the compiler's excess-property
// check, so the run time keeps only what the event's shape allows.
test('a key the event does not declare is dropped', () => {
  const loose: Record<string, unknown> = {
    email: 'person@example.com',
    screen: '/home'
  }

  expect(
    pickTrackedProperties({
      event: ANALYTICS_EVENT_ENUM.SCREEN_VIEWED,
      properties: loose
    })
  ).toEqual({ screen: '/home' })
})

test('a value of another type is dropped', () => {
  expect(
    pickTrackedProperties({
      event: ANALYTICS_EVENT_ENUM.SCREEN_VIEWED,
      properties: { screen: 404 }
    })
  ).toEqual({})
})

test('a control id travels as a string, and its label never does', () => {
  expect(
    pickTrackedProperties({
      event: ANALYTICS_EVENT_ENUM.CONTROL_PRESSED,
      properties: {
        control_id: 'home.open_settings',
        label: 'Settings',
        screen: '/home'
      }
    })
  ).toEqual({ control_id: 'home.open_settings', screen: '/home' })
})
