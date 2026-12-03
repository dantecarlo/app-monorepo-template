import { createElement, type ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'

import {
  ScreenTemplateFooterContext,
  useFloatingFooter,
  useScreenTemplateFooterState
} from '@/components/templates/ScreenTemplate/useScreenTemplateFooter.hook'
import { act, renderHook } from '@/test/test.helper'

const renderFloating = ({ isFloating }: { isFloating: boolean }) => {
  const footer = {
    hasFloatingFooter: false,
    setHasFloatingFooter: vi.fn()
  }
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      ScreenTemplateFooterContext.Provider,
      { value: footer },
      children
    )
  const view = renderHook(() => useFloatingFooter({ isFloating }), {
    wrapper
  })
  return { footer, view }
}

describe('useScreenTemplateFooter', () => {
  test('starts with no floating footer and records one', () => {
    const { result } = renderHook(() => useScreenTemplateFooterState())
    expect(result.current.hasFloatingFooter).toBe(false)

    act(() => result.current.setHasFloatingFooter(true))
    expect(result.current.hasFloatingFooter).toBe(true)
  })

  test('a floating footer marks its root while it is mounted', () => {
    const { footer, view } = renderFloating({ isFloating: true })
    expect(footer.setHasFloatingFooter).toHaveBeenLastCalledWith(true)

    view.unmount()
    expect(footer.setHasFloatingFooter).toHaveBeenLastCalledWith(false)
  })

  test('a docked footer leaves its root unmarked', () => {
    const { footer } = renderFloating({ isFloating: false })
    expect(footer.setHasFloatingFooter).not.toHaveBeenCalled()
  })
})
