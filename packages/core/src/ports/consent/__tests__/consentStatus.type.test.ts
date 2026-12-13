import { expect, test } from 'vitest'

import { CONSENT_STATUS_ENUM } from '#src/index'

test('names the four consent statuses', () => {
  expect(CONSENT_STATUS_ENUM).toEqual({
    DENIED: 'denied',
    GRANTED: 'granted',
    NOT_REQUIRED: 'not-required',
    PENDING: 'pending'
  })
})
