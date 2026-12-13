import { describe, expect, test } from 'vitest'

import { AppError } from '@/errors/AppError.helper'
import { runQuery } from '@/errors/runQuery.helper'
import type { IQueryAnswer } from '@/errors/runQuery.type'
import { SERVICE_ERROR_CODE_ENUM } from '@/errors/serviceError.constant'

const ROW = { id: 'row-1' }
const VENDOR_ERROR = { code: '42501', message: 'permission denied' }
const UNIQUE_VIOLATION = { code: '23505', message: 'duplicate key' }
const DESCRIPTOR = {
  code: 'ROWS_FETCH_FAILED',
  messageKey: 'rows.error.fetch'
} as const
const DUPLICATE = {
  code: 'ROW_DUPLICATE',
  messageKey: 'rows.error.duplicate'
} as const

const answerOf = <TData>({
  data,
  error
}: IQueryAnswer<TData>): Promise<IQueryAnswer<TData>> =>
  Promise.resolve({ data, error })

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

describe('runQuery', () => {
  test('returns the data of an answer with no error', async () => {
    await expect(
      runQuery({
        error: DESCRIPTOR,
        query: () => answerOf({ data: [ROW], error: null })
      })
    ).resolves.toEqual([ROW])
  })

  test('returns null data from an answer with no error and no rows', async () => {
    await expect(
      runQuery({
        error: DESCRIPTOR,
        query: () => answerOf({ data: null, error: null })
      })
    ).resolves.toBeNull()
  })

  test("throws the descriptor's AppError with the answer's error as cause", async () => {
    const thrown = await rejectionOf({
      promise: runQuery({
        error: DESCRIPTOR,
        query: () => answerOf({ data: null, error: VENDOR_ERROR })
      })
    })

    expect(thrown).toBeInstanceOf(AppError)
    expect(thrown).toMatchObject({
      cause: VENDOR_ERROR,
      code: DESCRIPTOR.code,
      messageKey: DESCRIPTOR.messageKey
    })
  })

  test("throws the AppError a classifier picks for the answer's error", async () => {
    const classify = ({ error }: { error: unknown }): AppError =>
      new AppError({
        cause: error,
        ...((error as { code?: string }).code === UNIQUE_VIOLATION.code
          ? DUPLICATE
          : DESCRIPTOR)
      })

    const thrown = await rejectionOf({
      promise: runQuery({
        error: classify,
        query: () => answerOf({ data: null, error: UNIQUE_VIOLATION })
      })
    })

    expect(thrown).toBeInstanceOf(AppError)
    expect(thrown).toMatchObject({
      cause: UNIQUE_VIOLATION,
      code: DUPLICATE.code,
      messageKey: DUPLICATE.messageKey
    })
  })

  test('throws what buildServiceError makes of a query that rejects', async () => {
    const plain = new Error('socket hang up')
    const named = new AppError({ code: SERVICE_ERROR_CODE_ENUM.FORBIDDEN })

    const fromPlain = await rejectionOf({
      promise: runQuery({
        error: DESCRIPTOR,
        query: () => Promise.reject(plain)
      })
    })
    const fromNamed = await rejectionOf({
      promise: runQuery({
        error: DESCRIPTOR,
        query: () => Promise.reject(named)
      })
    })

    expect(fromPlain).toBeInstanceOf(AppError)
    expect(fromPlain).toMatchObject({
      cause: plain,
      code: SERVICE_ERROR_CODE_ENUM.UNKNOWN
    })
    expect(fromNamed).toBe(named)
  })

  test('throws what buildServiceError makes of a query that throws before it answers', async () => {
    const plain = new Error('client not configured')

    const thrown = await rejectionOf({
      promise: runQuery({
        error: DESCRIPTOR,
        query: () => {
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
