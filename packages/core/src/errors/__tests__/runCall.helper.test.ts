import { describe, expect, test } from 'vitest'

import { AppError } from '@/errors/AppError.helper'
import { runCall } from '@/errors/runCall.helper'
import { SERVICE_ERROR_CODE_ENUM } from '@/errors/serviceError.constant'

const SESSION = { accessToken: 'token', userId: 'usr_1' }

const rejectionOf = async ({
  promise
}: {
  promise: Promise<unknown>
}): Promise<unknown> =>
  promise.then(
    () => {
      throw new Error('expected the runner to reject')
    },
    (error: unknown) => error
  )

describe('runCall', () => {
  test('resolves to what the call resolves to', async () => {
    await expect(
      runCall({ call: () => Promise.resolve(SESSION) })
    ).resolves.toBe(SESSION)
  })

  test('throws what buildServiceError makes of a call that rejects', async () => {
    const plain = new Error('fetch failed')
    const named = new AppError({
      code: 'AUTH_INVALID_CREDENTIALS',
      messageKey: 'auth.error.invalidCredentials'
    })

    const fromPlain = await rejectionOf({
      promise: runCall({ call: () => Promise.reject(plain) })
    })
    const fromNamed = await rejectionOf({
      promise: runCall({ call: () => Promise.reject(named) })
    })

    expect(fromPlain).toBeInstanceOf(AppError)
    expect(fromPlain).toMatchObject({
      cause: plain,
      code: SERVICE_ERROR_CODE_ENUM.UNKNOWN
    })
    expect(fromNamed).toBe(named)
  })

  test('throws what buildServiceError makes of a call that throws before it returns', async () => {
    const plain = new Error('gateway not configured')

    const thrown = await rejectionOf({
      promise: runCall({
        call: () => {
          throw plain
        }
      })
    })

    expect(thrown).toBeInstanceOf(AppError)
    expect(thrown).toMatchObject({
      cause: plain,
      code: SERVICE_ERROR_CODE_ENUM.UNKNOWN
    })
  })
})
