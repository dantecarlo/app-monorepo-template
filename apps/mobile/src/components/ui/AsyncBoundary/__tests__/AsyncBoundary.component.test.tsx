import { DEFAULT_LANGUAGE, resources } from '@app/i18n'
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary/AsyncBoundary.component'
import { Text } from '@/components/ui/Text/Text.component'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

const english = resources[DEFAULT_LANGUAGE].translation
const CONTENT = 'Loaded content'
const OWN_EMPTY = 'Nothing saved yet'

describe('AsyncBoundary (mobile)', () => {
  test('renders its children when nothing suspends or throws', () => {
    renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary>
          <Text>{CONTENT}</Text>
        </AsyncBoundary>
      )
    })

    expect(screen.getByText(CONTENT)).toBeTruthy()
  })

  test("renders the project's fallback for each data state", () => {
    const onRetry = vi.fn()
    const loading = renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.LOADING }}>
          <Text>{CONTENT}</Text>
        </AsyncBoundary>
      )
    })
    expect(screen.getByLabelText(english.common.loading)).toBeTruthy()
    loading.unmount()

    const empty = renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.EMPTY }}>
          <Text>{CONTENT}</Text>
        </AsyncBoundary>
      )
    })
    expect(
      screen.getByText(english.components.emptyState.title)
    ).toBeTruthy()
    empty.unmount()

    renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary state={{ onRetry, status: DataStatusEnum.ERROR }}>
          <Text>{CONTENT}</Text>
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
    renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary
          fallbacks={{ empty: <Text>{OWN_EMPTY}</Text> }}
          state={{ status: DataStatusEnum.EMPTY }}
        >
          <Text>{CONTENT}</Text>
        </AsyncBoundary>
      )
    })

    expect(screen.getByText(OWN_EMPTY)).toBeTruthy()
    expect(
      screen.queryByText(english.components.emptyState.title)
    ).toBeNull()
  })

  test('renders its children while the data refreshes', () => {
    renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary state={{ status: DataStatusEnum.REFRESHING }}>
          <Text>{CONTENT}</Text>
        </AsyncBoundary>
      )
    })

    expect(screen.getByText(CONTENT)).toBeTruthy()
  })

  test("renders the empty state's call to action", () => {
    const onPress = vi.fn()
    renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary
          state={{
            cta: { label: 'Add item', onPress },
            status: DataStatusEnum.EMPTY
          }}
        >
          <Text>{CONTENT}</Text>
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
      return <Text>{CONTENT}</Text>
    }

    renderWithI18n({
      language: DEFAULT_LANGUAGE,
      ui: (
        <AsyncBoundary>
          <Child />
        </AsyncBoundary>
      )
    })
    expect(
      screen.getByText(english.components.errorState.title)
    ).toBeTruthy()
    expect(screen.queryByText('Load failed')).toBeNull()
    child.throws = false
    fireEvent.click(
      screen.getByRole('button', {
        name: english.components.errorState.retry
      })
    )

    expect(screen.getByText(CONTENT)).toBeTruthy()
    consoleError.mockRestore()
  })
})
