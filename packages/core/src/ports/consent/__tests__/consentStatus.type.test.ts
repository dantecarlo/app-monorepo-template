import { expect, test } from 'vitest'

import { CONSENT_STATUS } from '#src/index'

test('names the four consent statuses', () => {
  expect(CONSENT_STATUS).toEqual({
    DENIED: 'denied',
    GRANTED: 'granted',
    NOT_REQUIRED: 'not-required',
    PENDING: 'pending'
  })
})
