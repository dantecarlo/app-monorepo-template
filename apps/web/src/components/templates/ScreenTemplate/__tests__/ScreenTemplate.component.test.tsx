import { LanguageEnum, resources } from '@app/i18n'
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { ScreenSectionStatusEnum } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

const { translation } = resources[LanguageEnum.EN]
const SCROLLED_Y = 120

const renderItems = () =>
  renderWithIntl({
    ui: (
      <ScreenTemplate.Root>
        <ScreenTemplate.Header backLabel="Back" title="Items" />
        <ScreenTemplate.Content>
          <ScreenTemplate.Section
            state={{ status: ScreenSectionStatusEnum.READY }}
          >
            <p>First item</p>
          </ScreenTemplate.Section>
        </ScreenTemplate.Content>
        <ScreenTemplate.Footer>
          <button type="button">Add item</button>
        </ScreenTemplate.Footer>
      </ScreenTemplate.Root>
    )
  })

describe('ScreenTemplate', () => {
  test("renders the header and a ready section's children", () => {
    renderItems()

    expect(screen.getByRole('heading', { name: 'Items' })).toBeTruthy()
    expect(screen.getByText('First item')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy()
  })

  test('has no accessibility violations', async () => {
    const { container } = renderItems()
    expect(await axe(container)).toHaveNoViolations()
  })

  test('each section renders its own data state', () => {
    const onRetry = vi.fn()
    renderWithIntl({
      ui: (
        <ScreenTemplate.Content>
          <ScreenTemplate.Section
            state={{ status: ScreenSectionStatusEnum.LOADING }}
          >
            <p>Loaded stats</p>
          </ScreenTemplate.Section>
          <ScreenTemplate.Section
            state={{ onRetry, status: ScreenSectionStatusEnum.ERROR }}
          >
            <p>Loaded list</p>
          </ScreenTemplate.Section>
        </ScreenTemplate.Content>
      )
    })

    expect(
      screen.getByRole('status', { name: translation.common.loading })
    ).toBeTruthy()
    expect(screen.getByRole('alert')).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', {
        name: translation.components.errorState.retry
      })
    )
    expect(onRetry).toHaveBeenCalledOnce()
    expect(screen.queryByText('Loaded stats')).toBeNull()
    expect(screen.queryByText('Loaded list')).toBeNull()
  })

  test('an empty section leaves the other sections in place', () => {
    renderWithIntl({
      ui: (
        <ScreenTemplate.Content>
          <ScreenTemplate.Section
            state={{ status: ScreenSectionStatusEnum.READY }}
          >
            <input aria-label="Search" />
          </ScreenTemplate.Section>
          <ScreenTemplate.Section
            state={{
              message: 'Try another word',
              status: ScreenSectionStatusEnum.EMPTY,
              title: 'No results'
            }}
          >
            <p>Results</p>
          </ScreenTemplate.Section>
        </ScreenTemplate.Content>
      )
    })

    expect(screen.getByRole('textbox', { name: 'Search' })).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'No results' })
    ).toBeTruthy()
    expect(screen.getByText('Try another word')).toBeTruthy()
    expect(screen.queryByText('Results')).toBeNull()
  })

  test('elevates the header once the content scrolls', () => {
    renderItems()
    const header = screen.getByRole('banner')
    expect(header.className).not.toContain('shadow-card')

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: SCROLLED_Y
    })
    fireEvent.scroll(window)

    expect(header.className).toContain('shadow-card')
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 0
    })
  })
})
