import {
  type MutationFunctionContext,
  QueryClient
} from '@tanstack/react-query'
import { describe, expect, test, vi } from 'vitest'

import { toMutationCallbacks } from '@/lib/query/mutationCallbacks.adapter'

const PARAMS = { id: 'item-1' }
const RESULT = { saved: true }
const FAILURE = new Error('refused')
const MUTATE_RESULT = undefined
const CONTEXT: MutationFunctionContext = {
  client: new QueryClient(),
  meta: undefined
}

const makeCallbacks = () => ({
  onError: vi.fn(),
  onMutate: vi.fn(),
  onSettled: vi.fn(),
  onSuccess: vi.fn()
})

describe('toMutationCallbacks', () => {
  test('hands onError the error and the params TanStack Query passes as arguments', () => {
    const callbacks = makeCallbacks()

    toMutationCallbacks(callbacks).onError?.(
      FAILURE,
      PARAMS,
      MUTATE_RESULT,
      CONTEXT
    )

    expect(callbacks.onError).toHaveBeenCalledWith({
      error: FAILURE,
      params: PARAMS
    })
  })

  test('hands onMutate the params TanStack Query passes as an argument', async () => {
    const callbacks = makeCallbacks()

    await toMutationCallbacks(callbacks).onMutate?.(PARAMS, CONTEXT)

    expect(callbacks.onMutate).toHaveBeenCalledWith({
      params: PARAMS
    })
  })

  test('leaves onMutate out when none is given, so the client default stays', () => {
    const { onError, onSettled, onSuccess } = makeCallbacks()

    expect(
      toMutationCallbacks({ onError, onSettled, onSuccess })
    ).not.toHaveProperty('onMutate')
  })

  test('hands onSettled the result, the error and the params TanStack Query passes as arguments', () => {
    const callbacks = makeCallbacks()

    toMutationCallbacks(callbacks).onSettled?.(
      RESULT,
      null,
      PARAMS,
      MUTATE_RESULT,
      CONTEXT
    )

    expect(callbacks.onSettled).toHaveBeenCalledWith({
      error: null,
      params: PARAMS,
      result: RESULT
    })
  })

  test('hands onSuccess the result and the params TanStack Query passes as arguments', () => {
    const callbacks = makeCallbacks()

    toMutationCallbacks(callbacks).onSuccess?.(
      RESULT,
      PARAMS,
      MUTATE_RESULT,
      CONTEXT
    )

    expect(callbacks.onSuccess).toHaveBeenCalledWith({
      params: PARAMS,
      result: RESULT
    })
  })
})
