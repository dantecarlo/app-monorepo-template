import { expect, test } from 'vitest'

import { pickPropertiesByShape } from '#src/ports/analytics/pickPropertiesByShape.helper'

// A shape that uses every kind of descriptor, as a project's event may.
const DESCRIPTORS = {
  attempts: { type: 'number' },
  control_id: { type: 'controlId' },
  outcomes: {
    items: {
      channel: { values: ['email', 'push'] },
      ok: { type: 'boolean' }
    }
  },
  plan: { optional: true, values: ['free', 'paid'] },
  screen: { type: 'string' }
} as const

test('keeps each value its descriptor allows', () => {
  expect(
    pickPropertiesByShape({
      descriptors: DESCRIPTORS,
      properties: {
        attempts: 2,
        control_id: 'home.open_settings',
        plan: 'paid',
        screen: '/home'
      }
    })
  ).toEqual({
    attempts: 2,
    control_id: 'home.open_settings',
    plan: 'paid',
    screen: '/home'
  })
})

test('drops a key outside the shape, a closed value outside its set and a value of another type', () => {
  expect(
    pickPropertiesByShape({
      descriptors: DESCRIPTORS,
      properties: {
        attempts: '2',
        phone: '+10000000000',
        plan: 'Jane Doe',
        screen: '/home'
      }
    })
  ).toEqual({ screen: '/home' })
})

test('filters each entry of a list to its item shape', () => {
  expect(
    pickPropertiesByShape({
      descriptors: DESCRIPTORS,
      properties: {
        outcomes: [
          { channel: 'email', ok: true, recipient: 'person@example.com' },
          { channel: 'fax', ok: false },
          'push'
        ]
      }
    })
  ).toEqual({
    outcomes: [{ channel: 'email', ok: true }, { ok: false }, {}]
  })
  expect(
    pickPropertiesByShape({
      descriptors: DESCRIPTORS,
      properties: { outcomes: 'email' }
    })
  ).toEqual({})
})
