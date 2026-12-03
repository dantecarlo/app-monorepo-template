import { describe, expect, test, vi } from 'vitest'

import { ErrorState } from '@/components/ui/ErrorState/ErrorState.component'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('ErrorState', () => {
  test('is exported as a function', () => {
    expect(typeof ErrorState).toBe('function')
  })

  test('renders through the status message and calls its retry', () => {
    const onRetry = vi.fn()
    render(<ErrorState onRetry={onRetry} title="Load failed" />)

    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.getByRole('header')).toBe(
      screen.getByText('Load failed')
    )
    fireEvent.click(screen.getByRole('button'))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
