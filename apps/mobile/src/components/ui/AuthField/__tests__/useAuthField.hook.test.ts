import { describe, expect, test } from 'vitest'

import { useAuthField } from '@/components/ui/AuthField/useAuthField.hook'
import { act, renderHook } from '@/test/test.helper'

describe('useAuthField (mobile)', () => {
  test('a press shows the value and the next one hides it', () => {
    const { result } = renderHook(() =>
      useAuthField({ isError: false, isPassword: true })
    )

    expect(result.current.secureEntry).toBe(true)
    act(() => {
      result.current.onTogglePassword()
    })
    expect(result.current.secureEntry).toBe(false)
    act(() => {
      result.current.onTogglePassword()
    })
    expect(result.current.secureEntry).toBe(true)
  })

  test('two presses before a render hide the value again', () => {
    const { result } = renderHook(() =>
      useAuthField({ isError: false, isPassword: true })
    )
    const { onTogglePassword } = result.current

    act(() => {
      onTogglePassword()
      onTogglePassword()
    })

    expect(result.current.showPassword).toBe(false)
  })
})
