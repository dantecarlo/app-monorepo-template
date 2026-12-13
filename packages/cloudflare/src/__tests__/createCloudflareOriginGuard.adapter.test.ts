import { ORIGIN_GUARD_REASON_ENUM } from '@app/core'
import { expect, test } from 'vitest'

import { createCloudflareOriginGuard } from '#src/createCloudflareOriginGuard.adapter'

const SECRET = 'origin-secret'

const makeHeaders = ({ value }: { value: string | null }) => ({
  get: () => value
})

test('assertTrustedOrigin passes through when no secret is configured', () => {
  const guard = createCloudflareOriginGuard({ originSecret: undefined })
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: null })
  })
  expect(result.trusted).toBe(true)
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.NOT_CONFIGURED)
})

test('assertTrustedOrigin trusts when the header matches the secret', () => {
  const guard = createCloudflareOriginGuard({ originSecret: SECRET })
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: SECRET })
  })
  expect(result.trusted).toBe(true)
  expect(result.reason).toBeUndefined()
})

test('assertTrustedOrigin rejects a missing header', () => {
  const guard = createCloudflareOriginGuard({ originSecret: SECRET })
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: null })
  })
  expect(result.trusted).toBe(false)
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.MISSING_HEADER)
})

test('assertTrustedOrigin rejects a mismatched header', () => {
  const guard = createCloudflareOriginGuard({ originSecret: SECRET })
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: 'wrong' })
  })
  expect(result.trusted).toBe(false)
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.MISMATCH)
})

test('assertTrustedOrigin rejects an equal-length mismatch via edge-safe constant-time compare', () => {
  const guard = createCloudflareOriginGuard({ originSecret: SECRET })
  const sameLengthWrong = 'x'.repeat(SECRET.length)
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: sameLengthWrong })
  })
  expect(result.trusted).toBe(false)
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.MISMATCH)
})

test('assertTrustedOrigin rejects a single trailing-character difference', () => {
  const guard = createCloudflareOriginGuard({ originSecret: SECRET })
  const lastCharWrong = `${SECRET.slice(0, -1)}X`
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: lastCharWrong })
  })
  expect(result.trusted).toBe(false)
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.MISMATCH)
})

test('assertTrustedOrigin rejects a length-mismatch (prefix) header as untrusted', () => {
  const guard = createCloudflareOriginGuard({ originSecret: SECRET })
  const result = guard.assertTrustedOrigin({
    headers: makeHeaders({ value: SECRET.slice(0, -1) })
  })
  expect(result.trusted).toBe(false)
  expect(result.reason).toBe(ORIGIN_GUARD_REASON_ENUM.MISMATCH)
})
