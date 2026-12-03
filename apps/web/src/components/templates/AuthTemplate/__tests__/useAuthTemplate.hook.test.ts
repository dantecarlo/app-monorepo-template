import type { FormEvent } from 'react'
import { describe, expect, test, vi } from 'vitest'

import { useAuthTemplate } from '@/components/templates/AuthTemplate/useAuthTemplate.hook'
import { renderHook } from '@/test/test.helper'

describe('useAuthTemplate', () => {
  test('prevents the page reload and calls the submit', () => {
    const onSubmit = vi.fn()
    const event = {
      preventDefault: vi.fn()
    } as unknown as FormEvent<HTMLFormElement>
    const { result } = renderHook(() => useAuthTemplate({ onSubmit }))

    result.current.onFormSubmit(event)

    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})
