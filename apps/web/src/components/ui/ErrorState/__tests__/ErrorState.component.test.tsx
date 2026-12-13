import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { ErrorState } from '@/components/ui/ErrorState/ErrorState.component'
import { ErrorStateCodeEnum } from '@/components/ui/ErrorState/ErrorState.constant'
import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.provider'
import { withCopy } from '@/test/intl.helper'

const messages = {
  components: {
    errorState: {
      byCode: {
        '403': {
          message: 'Access denied message',
          title: 'Access denied'
        },
        '404': { message: 'Not found message', title: 'Not found' },
        '500': { message: 'Server error message', title: 'Server error' },
        offline: {
          message: 'Offline message',
          title: 'No connection'
        }
      },
      message: 'Something went wrong.',
      retry: 'Try again',
      title: 'An error occurred'
    }
  }
}

const renderErrorState = ({
  code,
  onRetry,
  resetErrorBoundary,
  title
}: Partial<React.ComponentProps<typeof ErrorState>> = {}) =>
  render(
    <AppI18nProvider locale="en" messages={withCopy({ copy: messages })}>
      <ErrorState
        code={code}
        onRetry={onRetry}
        resetErrorBoundary={resetErrorBoundary}
        title={title}
      />
    </AppI18nProvider>
  )

describe('ErrorState', () => {
  test('renders generic copy when no code', () => {
    renderErrorState()
    expect(screen.getByText('An error occurred')).toBeTruthy()
    expect(screen.getByText('Something went wrong.')).toBeTruthy()
  })

  test('renders code-specific copy for 404', () => {
    renderErrorState({ code: ErrorStateCodeEnum.NOT_FOUND })
    expect(screen.getByText('Not found')).toBeTruthy()
  })

  test('renders retry button and calls onRetry', () => {
    const onRetry = vi.fn()
    renderErrorState({ onRetry })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  test('calls resetErrorBoundary as fallback retry', () => {
    const resetErrorBoundary = vi.fn()
    renderErrorState({ resetErrorBoundary })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(resetErrorBoundary).toHaveBeenCalledOnce()
  })

  test('does not render retry button when neither onRetry nor resetErrorBoundary given', () => {
    renderErrorState()
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('has role=alert', () => {
    renderErrorState()
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  test('renders through the status message and calls its retry', () => {
    const onRetry = vi.fn()
    renderErrorState({ onRetry, title: 'Load failed' })
    expect(
      screen.getByRole('heading', { name: 'Load failed' })
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
