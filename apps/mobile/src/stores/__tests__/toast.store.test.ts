import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import {
  selectAddToast,
  selectRemoveToast,
  selectToasts,
  useToastStore
} from '@/stores/toast.store'

beforeEach(() => {
  useToastStore.setState({ toasts: [] })
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('toast.store', () => {
  test('starts with an empty toasts list', () => {
    expect(selectToasts({ state: useToastStore.getState() })).toHaveLength(
      0
    )
  })

  test('add appends a toast with an auto-generated id', () => {
    selectAddToast({ state: useToastStore.getState() })({
      message: 'Hello',
      variant: 'success'
    })
    const toasts = selectToasts({ state: useToastStore.getState() })
    expect(toasts).toHaveLength(1)
    expect(toasts[0]!.message).toBe('Hello')
    expect(toasts[0]!.variant).toBe('success')
    expect(typeof toasts[0]!.id).toBe('string')
  })

  test('remove removes a toast by id', () => {
    selectAddToast({ state: useToastStore.getState() })({
      message: 'A',
      variant: 'info'
    })
    const id = selectToasts({ state: useToastStore.getState() })[0]!.id
    selectRemoveToast({ state: useToastStore.getState() })({ id })
    expect(selectToasts({ state: useToastStore.getState() })).toHaveLength(
      0
    )
  })

  test('clear removes all toasts', () => {
    selectAddToast({ state: useToastStore.getState() })({
      message: 'A',
      variant: 'info'
    })
    selectAddToast({ state: useToastStore.getState() })({
      message: 'B',
      variant: 'error'
    })
    useToastStore.getState().clear()
    expect(selectToasts({ state: useToastStore.getState() })).toHaveLength(
      0
    )
  })

  test('toast auto-dismisses after 4 seconds', () => {
    selectAddToast({ state: useToastStore.getState() })({
      message: 'Auto',
      variant: 'info'
    })
    expect(selectToasts({ state: useToastStore.getState() })).toHaveLength(
      1
    )
    vi.advanceTimersByTime(4000)
    expect(selectToasts({ state: useToastStore.getState() })).toHaveLength(
      0
    )
  })
})
