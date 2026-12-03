import { LanguageEnum, resources } from '@app/i18n'
import { DataStatusEnum, ScreenFooterVariantEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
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
          <p>First item</p>
        </ScreenTemplate.Content>
        <ScreenTemplate.Footer>
          <button type="button">Add item</button>
        </ScreenTemplate.Footer>
      </ScreenTemplate.Root>
    )
  })

describe('ScreenTemplate', () => {
  test('renders the header and the content', () => {
    renderItems()

    expect(screen.getByRole('heading', { name: 'Items' })).toBeTruthy()
    expect(screen.getByRole('main').textContent).toBe('First item')
    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy()
  })

  test('has no accessibility violations', async () => {
    const { container } = renderItems()
    expect(await axe(container)).toHaveNoViolations()
  })

  test('a floating footer leaves room under the content', () => {
    renderWithIntl({
      ui: (
        <ScreenTemplate.Root>
          <ScreenTemplate.Content>
            <p>Body</p>
          </ScreenTemplate.Content>
          <ScreenTemplate.Footer
            variant={ScreenFooterVariantEnum.FLOATING}
          >
            <nav aria-label="Sections" />
          </ScreenTemplate.Footer>
        </ScreenTemplate.Root>
      )
    })
    const nav = screen.getByRole('navigation', { name: 'Sections' })
    const holder = nav.parentElement?.parentElement

    expect(
      screen.getByRole('main').compareDocumentPosition(nav) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(holder?.className).toContain('sticky')
    expect(holder?.className).not.toContain('fixed')
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  test('a list renders its data state under its header', () => {
    const onRetry = vi.fn()
    renderWithIntl({
      ui: (
        <ScreenTemplate.Root>
          <ScreenTemplate.List
            header={<input aria-label="Search" />}
            items={['First item']}
            keyOf={(item) => item}
            renderItem={(item) => <p>{item}</p>}
            state={{ onRetry, status: DataStatusEnum.ERROR }}
          />
        </ScreenTemplate.Root>
      )
    })

    expect(screen.getByRole('textbox', { name: 'Search' })).toBeTruthy()
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.queryByText('First item')).toBeNull()
    fireEvent.click(
      screen.getByRole('button', {
        name: translation.components.errorState.retry
      })
    )
    expect(onRetry).toHaveBeenCalledOnce()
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
