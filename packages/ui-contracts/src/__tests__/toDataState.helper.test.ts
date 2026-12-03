import { describe, expect, test, vi } from 'vitest'

import { DataStatusEnum } from '#src/dataState.constant'
import { toDataState } from '#src/toDataState.helper'

const SETTLED = { isError: false, isFetching: false, isLoading: false }
const EMPTY_MESSAGE = 'No items yet'

describe('toDataState', () => {
  test('maps a pending query to loading', () => {
    const state = toDataState({
      isEmpty: true,
      query: { ...SETTLED, isFetching: true, isLoading: true }
    })

    expect(state).toEqual({ status: DataStatusEnum.LOADING })
  })

  test('maps a failed query to an error with its retry', () => {
    const onRetry = vi.fn()

    const state = toDataState({
      error: { onRetry },
      isEmpty: true,
      query: { ...SETTLED, isError: true }
    })

    expect(state).toEqual({ onRetry, status: DataStatusEnum.ERROR })
  })

  test('maps an empty result to empty', () => {
    const state = toDataState({
      empty: { message: EMPTY_MESSAGE },
      isEmpty: true,
      query: SETTLED
    })

    expect(state).toEqual({
      message: EMPTY_MESSAGE,
      status: DataStatusEnum.EMPTY
    })
  })

  test('maps a refetch with data to refreshing', () => {
    const state = toDataState({
      isEmpty: false,
      query: { ...SETTLED, isFetching: true }
    })

    expect(state).toEqual({ status: DataStatusEnum.REFRESHING })
  })

  test('maps settled data to ready', () => {
    expect(toDataState({ isEmpty: false, query: SETTLED })).toEqual({
      status: DataStatusEnum.READY
    })
  })
})
