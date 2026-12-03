import { DEFAULT_LANGUAGE, resources } from '@app/i18n'
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary/AsyncBoundary.component'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

const english = resources[DEFAULT_LANGUAGE].translation
const CONTENT = 'Loaded content'
const OWN_EMPTY = 'Nothing saved yet'

describe('AsyncBoundary', () => {
  test('renders its children when nothing suspends or throws', () => {
    renderWithIntl({
      ui: (
        <AsyncBoundary>
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })

    expect(screen.getByText(CONTENT)).toBeInTheDocument()
  })

  test('has no accessibility violations', async () => {
    const { container } = renderWithIntl({
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.EMPTY }}>
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })

    expect(await axe(container)).toHaveNoViolations()
  })

  test("renders the project's fallback for each data state", () => {
    const onRetry = vi.fn()
    const loading = renderWithIntl({
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.LOADING }}>
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })
    expect(
      screen.getByRole('status', { name: english.common.loading })
    ).toBeInTheDocument()
    loading.unmount()

    const empty = renderWithIntl({
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.EMPTY }}>
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })
    expect(
      screen.getByText(english.components.emptyState.title)
    ).toBeInTheDocument()
    empty.unmount()

    renderWithIntl({
      ui: (
        <AsyncBoundary state={{ onRetry, status: DataStatusEnum.ERROR }}>
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })
    fireEvent.click(
      screen.getByRole('button', {
        name: english.components.errorState.retry
      })
    )

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(CONTENT)).toBeNull()
  })

  test("renders a block's own fallback in place of the project's", () => {
    renderWithIntl({
      ui: (
        <AsyncBoundary
          fallbacks={{ empty: <p>{OWN_EMPTY}</p> }}
          state={{ status: DataStatusEnum.EMPTY }}
        >
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })

    expect(screen.getByText(OWN_EMPTY)).toBeInTheDocument()
    expect(
      screen.queryByText(english.components.emptyState.title)
    ).toBeNull()
  })

  test('renders its children while the data refreshes', () => {
    renderWithIntl({
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.REFRESHING }}>
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })

    expect(screen.getByText(CONTENT)).toBeInTheDocument()
  })

  test("renders the empty state's call to action", () => {
    const onPress = vi.fn()
    renderWithIntl({
      ui: (
        <AsyncBoundary
          state={{
            cta: { label: 'Add item', onPress },
            status: DataStatusEnum.EMPTY
          }}
        >
          <p>{CONTENT}</p>
        </AsyncBoundary>
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add item' }))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test("renders the project's error state when a child throws, and its children again after a retry", () => {
    // React reports the error the boundary catches; the test reads the fallback instead.
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const child = { throws: true }
    const Child = () => {
      if (child.throws) throw new Error('Load failed')
      return <p>{CONTENT}</p>
    }

    renderWithIntl({
      ui: (
        <AsyncBoundary>
          <Child />
        </AsyncBoundary>
      )
    })
    expect(
      screen.getByText(english.components.errorState.title)
    ).toBeInTheDocument()
    expect(screen.queryByText('Load failed')).toBeNull()
    child.throws = false
    fireEvent.click(
      screen.getByRole('button', {
        name: english.components.errorState.retry
      })
    )

    expect(screen.getByText(CONTENT)).toBeInTheDocument()
    consoleError.mockRestore()
  })
})
