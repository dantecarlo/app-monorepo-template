import { DEFAULT_LANGUAGE, RESOURCES } from '@app/i18n'
import { beforeEach, describe, expect, test, vi } from 'vitest'

const { mockCaptureError } = vi.hoisted(() => ({
  mockCaptureError: vi.fn()
}))

vi.mock('@/lib/observability/observability.adapter', () => ({
  observability: { captureError: mockCaptureError }
}))

import RouteError from '@/app/error'
import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.provider'
import { BOUNDARY_ERROR_SOURCE } from '@/lib/observability/observability.constant'
import { fireEvent, render, screen } from '@/test/test.helper'

const MESSAGES = RESOURCES[DEFAULT_LANGUAGE].translation
const ERROR_STATE_COPY = MESSAGES.components.errorState

const routeError = ({
  error,
  retry
}: {
  error: Error
  retry: () => void
}) => (
  <AppI18nProvider locale={DEFAULT_LANGUAGE} messages={MESSAGES}>
    <RouteError error={error} reset={vi.fn()} unstable_retry={retry} />
  </AppI18nProvider>
)

const renderRouteError = ({ retry }: { retry: () => void }) =>
  render(routeError({ error: new Error('render failed'), retry }))

describe('RouteError', () => {
  beforeEach(() => {
    mockCaptureError.mockClear()
  })

  test('renders the generic error state for a render crash', () => {
    renderRouteError({ retry: vi.fn() })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(ERROR_STATE_COPY.title)
    expect(alert).toHaveTextContent(ERROR_STATE_COPY.message)
  })

  test('retries the segment when Try again is pressed', () => {
    const retry = vi.fn()
    renderRouteError({ retry })

    fireEvent.click(
      screen.getByRole('button', { name: ERROR_STATE_COPY.retry })
    )

    expect(retry).toHaveBeenCalledOnce()
  })

  test('reports the crash to observability once', () => {
    const error = new Error('render failed')
    const retry = vi.fn()
    const { rerender } = render(routeError({ error, retry }))

    rerender(routeError({ error, retry }))

    expect(mockCaptureError).toHaveBeenCalledOnce()
    expect(mockCaptureError).toHaveBeenCalledWith({
      context: { source: BOUNDARY_ERROR_SOURCE },
      error
    })
  })

  test('reports the crash once across a rerender, an unmount and a new render', () => {
    const error = new Error('render failed')
    const retry = vi.fn()
    const { rerender, unmount } = render(routeError({ error, retry }))

    rerender(routeError({ error, retry }))
    unmount()
    render(routeError({ error, retry }))

    expect(mockCaptureError).toHaveBeenCalledOnce()
  })
})
