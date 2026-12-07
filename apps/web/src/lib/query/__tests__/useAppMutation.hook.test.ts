import { AppError } from '@app/core'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import {
  createQueryWrapper,
  createTestQueryClient
} from '@/test/query.helper'
import { act, renderHook, waitFor } from '@/test/test.helper'

const { TRANSLATED, mockNotify } = vi.hoisted(() => ({
  TRANSLATED: {
    'errors.itemsSaveFailed': 'Could not save the item'
  } as Record<string, string>,
  mockNotify: vi.fn()
}))

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: (key: string) => key in TRANSLATED,
    locale: 'en',
    t: (key: string) => TRANSLATED[key] ?? key
  })
}))

import { useAppMutation } from '@/lib/query/useAppMutation.hook'

const SAVE_KEY = toQueryKey({
  segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.DETAIL]
})
const ITEMS_KEY = toQueryKey({ segments: [QueryKeySegmentEnum.ITEMS] })
const ITEMS_LIST_KEY = toQueryKey({
  params: { limit: 1, search: '' },
  segments: [QueryKeySegmentEnum.ITEMS, QueryKeySegmentEnum.LIST]
})
const OTHER_KEY = toQueryKey({
  params: { id: 'other' },
  segments: [QueryKeySegmentEnum.DETAIL]
})

describe('useAppMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('shows a success toast when successMessage is provided', async () => {
    const { result } = renderHook(
      () =>
        useAppMutation({
          key: SAVE_KEY,
          mutation: async () => 'ok',
          successMessage: 'Saved!'
        }),
      { wrapper: createQueryWrapper({ notify: mockNotify }) }
    )

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(mockNotify).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Saved!', variant: 'success' })
    )
  })

  test('shows an error toast with the override message on failure', async () => {
    const { result } = renderHook(
      () =>
        useAppMutation({
          errorMessage: 'Save failed',
          key: SAVE_KEY,
          mutation: async (): Promise<string> => {
            throw new Error('boom')
          }
        }),
      { wrapper: createQueryWrapper({ notify: mockNotify }) }
    )

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(mockNotify).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Save failed', variant: 'error' })
    )
  })

  test("a failed mutation hands its error toast to the provider's notifier", async () => {
    const { result } = renderHook(
      () =>
        useAppMutation({
          key: SAVE_KEY,
          mutation: async (): Promise<string> => {
            throw new AppError({
              code: 'ITEMS_SAVE_FAILED',
              messageKey: 'errors.itemsSaveFailed'
            })
          }
        }),
      { wrapper: createQueryWrapper({ notify: mockNotify }) }
    )

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(mockNotify).toHaveBeenCalledExactlyOnceWith({
      message: 'Could not save the item',
      variant: 'error'
    })
  })

  test('still runs the caller onSuccess callback', async () => {
    const onSuccess = vi.fn()
    const { result } = renderHook(
      () =>
        useAppMutation({
          key: SAVE_KEY,
          mutation: async () => 'ok',
          onSuccess
        }),
      { wrapper: createQueryWrapper() }
    )

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  test("returns only the fields of the app's own mutation result", async () => {
    const { result } = renderHook(
      () => useAppMutation({ key: SAVE_KEY, mutation: async () => 'ok' }),
      { wrapper: createQueryWrapper() }
    )

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(Object.keys(result.current).sort()).toEqual([
      'data',
      'error',
      'isError',
      'isPending',
      'isSuccess',
      'mutate',
      'reset'
    ])
    expect(result.current).toEqual({
      data: 'ok',
      error: null,
      isError: false,
      isPending: false,
      isSuccess: true,
      mutate: expect.any(Function),
      reset: expect.any(Function)
    })
  })

  test("hands the caller's callbacks one object with the outcome and the params", async () => {
    const onError = vi.fn()
    const onSuccess = vi.fn()
    const failure = new Error('boom')
    const { result } = renderHook(
      () =>
        useAppMutation({
          key: SAVE_KEY,
          mutation: async ({ fail }: { fail: boolean }) => {
            if (fail) throw failure
            return 'ok'
          },
          onError,
          onSuccess
        }),
      { wrapper: createQueryWrapper() }
    )

    act(() => result.current.mutate({ fail: false }))
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce())
    act(() => result.current.mutate({ fail: true }))
    await waitFor(() => expect(onError).toHaveBeenCalledOnce())

    expect(onSuccess).toHaveBeenCalledWith({
      params: { fail: false },
      result: 'ok'
    })
    expect(onError).toHaveBeenCalledWith({
      error: failure,
      params: { fail: true }
    })
  })

  test('hands the caller what its adapter makes of the result', async () => {
    const onSuccess = vi.fn()
    const { result } = renderHook(
      () =>
        useAppMutation({
          adapter: ({
            dto
          }: {
            dto: { secret: string; userId: string }
          }) => ({
            userId: dto.userId
          }),
          key: SAVE_KEY,
          mutation: async () => ({ secret: 'token', userId: 'usr_1' }),
          onSuccess
        }),
      { wrapper: createQueryWrapper() }
    )

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual({ userId: 'usr_1' })
    expect(onSuccess).toHaveBeenCalledWith({
      params: undefined,
      result: { userId: 'usr_1' }
    })
  })
})

describe('useAppMutation options and result', () => {
  test("runs the caller's onMutate with the params first, and onSettled with the outcome", async () => {
    const onMutate = vi.fn()
    const onSettled = vi.fn()
    const failure = new Error('boom')
    const mutation = vi.fn(async ({ fail }: { fail: boolean }) => {
      if (fail) throw failure
      return 'ok'
    })
    const { result } = renderHook(
      () =>
        useAppMutation({ key: SAVE_KEY, mutation, onMutate, onSettled }),
      { wrapper: createQueryWrapper() }
    )

    act(() => result.current.mutate({ fail: false }))
    await waitFor(() => expect(onSettled).toHaveBeenCalledOnce())
    act(() => result.current.mutate({ fail: true }))
    await waitFor(() => expect(onSettled).toHaveBeenCalledTimes(2))

    expect(onMutate).toHaveBeenNthCalledWith(1, {
      params: { fail: false }
    })
    expect(onMutate).toHaveBeenNthCalledWith(2, { params: { fail: true } })
    expect(onMutate.mock.invocationCallOrder[0]).toBeLessThan(
      mutation.mock.invocationCallOrder[0] ?? 0
    )
    expect(onSettled).toHaveBeenNthCalledWith(1, {
      error: null,
      params: { fail: false },
      result: 'ok'
    })
    expect(onSettled).toHaveBeenNthCalledWith(2, {
      error: failure,
      params: { fail: true },
      result: undefined
    })
  })

  test('caches the mutation under its key', async () => {
    const client = createTestQueryClient()
    const { result } = renderHook(
      () => useAppMutation({ key: SAVE_KEY, mutation: async () => 'ok' }),
      { wrapper: createQueryWrapper({ client }) }
    )

    act(() => result.current.mutate(undefined))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(
      client.getMutationCache().find({ mutationKey: SAVE_KEY })
    ).toBeDefined()
  })

  test('runs the onSettled of one mutate call once that call settles', async () => {
    const onSettled = vi.fn()
    const { result } = renderHook(
      () => useAppMutation({ key: SAVE_KEY, mutation: async () => 'ok' }),
      { wrapper: createQueryWrapper() }
    )

    act(() => result.current.mutate(undefined, { onSettled }))

    await waitFor(() => expect(onSettled).toHaveBeenCalledOnce())
    expect(result.current.isSuccess).toBe(true)
  })

  test('is pending while a mutation is in flight, and not once it settles', async () => {
    const settled: { resolve: (value: string) => void } = {
      resolve: () => undefined
    }
    const { result } = renderHook(
      () =>
        useAppMutation({
          key: SAVE_KEY,
          mutation: () =>
            new Promise<string>((resolve) => {
              settled.resolve = resolve
            })
        }),
      { wrapper: createQueryWrapper() }
    )
    expect(result.current.isPending).toBe(false)

    act(() => result.current.mutate(undefined))

    await waitFor(() => expect(result.current.isPending).toBe(true))
    expect(result.current.isSuccess).toBe(false)

    await act(async () => {
      settled.resolve('ok')
    })

    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current.data).toBe('ok')
  })

  test('reset clears the outcome of the last run', async () => {
    const { result } = renderHook(
      () => useAppMutation({ key: SAVE_KEY, mutation: async () => 'ok' }),
      { wrapper: createQueryWrapper() }
    )
    act(() => result.current.mutate(undefined))
    await waitFor(() => expect(result.current.data).toBe('ok'))

    act(() => result.current.reset())

    await waitFor(() => expect(result.current.data).toBeUndefined())
    expect(result.current.isSuccess).toBe(false)
    expect(result.current.isError).toBe(false)
  })

  test('keeps the same result object across a rerender while its fields are unchanged', () => {
    const { rerender, result } = renderHook(
      () => useAppMutation({ key: SAVE_KEY, mutation: async () => 'ok' }),
      { wrapper: createQueryWrapper() }
    )
    const first = result.current

    rerender()

    expect(result.current).toBe(first)
  })

  test('refreshes every key it invalidates once it succeeds, and none on failure', async () => {
    const client = createTestQueryClient()
    client.setQueryData(ITEMS_LIST_KEY, ['item'])
    client.setQueryData(OTHER_KEY, 'other')
    const isStale = ({ key }: { key: readonly unknown[] }) =>
      client.getQueryCache().find({ queryKey: key })?.state.isInvalidated
    const { result } = renderHook(
      () =>
        useAppMutation({
          invalidates: [ITEMS_KEY],
          key: SAVE_KEY,
          mutation: async ({ fail }: { fail: boolean }) => {
            if (fail) throw new Error('refused')
            return 'ok'
          }
        }),
      { wrapper: createQueryWrapper({ client }) }
    )

    act(() => result.current.mutate({ fail: true }))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(isStale({ key: ITEMS_LIST_KEY })).toBe(false)

    act(() => result.current.mutate({ fail: false }))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(isStale({ key: ITEMS_LIST_KEY })).toBe(true)
    expect(isStale({ key: OTHER_KEY })).toBe(false)
  })
})
