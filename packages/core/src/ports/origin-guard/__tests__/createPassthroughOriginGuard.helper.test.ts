import { expect, test } from 'vitest'

import { createPassthroughOriginGuard } from '#src/ports/origin-guard/createPassthroughOriginGuard.helper'
import { ORIGIN_GUARD_REASON_ENUM } from '#src/ports/origin-guard/originGuardReason.constant'

const makeHeaders = ({ value }: { value: string | null }) => ({
  get: () => value
})

test('assertTrustedOrigin always trusts regardless of headers', () => {
  const guard = createPassthroughOriginGuard()
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: null })
  })
  expect(result.trusted).toBe(true)
})

test('assertTrustedOrigin reports the NOT_CONFIGURED reason', () => {
  const guard = createPassthroughOriginGuard()
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: 'whatever' })
  })
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.NOT_CONFIGURED)
})
