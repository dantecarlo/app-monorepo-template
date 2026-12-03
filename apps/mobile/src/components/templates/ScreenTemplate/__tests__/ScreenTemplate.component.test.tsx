import { LanguageEnum, resources } from '@app/i18n'
import { describe, expect, test, vi } from 'vitest'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import {
  SCREEN_TEMPLATE_DOCK_CLEARANCE,
  ScreenSectionStatusEnum
} from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
import { Button } from '@/components/ui/Button/Button.component'
import { Text } from '@/components/ui/Text/Text.component'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

// The mobile tests run without the DOM lib: this is the part of a rendered
// host element they read.
interface IHostNode {
  getAttribute: (name: string) => string | null
  parentElement: IHostNode | null
}

const { translation } = resources[LanguageEnum.EN]
const SCROLLED_Y = 120

const headerRootStyle = () =>
  JSON.parse(
    (
      screen.getByRole('header') as unknown as IHostNode
    ).parentElement?.getAttribute('data-style') ?? '{}'
  )

describe('ScreenTemplate', () => {
  test("renders the header and a ready section's children", () => {
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <ScreenTemplate.Root>
          <ScreenTemplate.Header backLabel="Back" title="Items" />
          <ScreenTemplate.Content>
            <ScreenTemplate.Section
              state={{ status: ScreenSectionStatusEnum.READY }}
            >
              <Text>First item</Text>
            </ScreenTemplate.Section>
          </ScreenTemplate.Content>
          <ScreenTemplate.Footer>
            <Button>Add item</Button>
          </ScreenTemplate.Footer>
        </ScreenTemplate.Root>
      )
    })

    expect(screen.getByRole('header')).toBe(screen.getByText('Items'))
    expect(screen.getByText('First item')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy()
  })

  test('each section renders its own data state', () => {
    const onRetry = vi.fn()
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <ScreenTemplate.Content>
          <ScreenTemplate.Section
            state={{ status: ScreenSectionStatusEnum.LOADING }}
          >
            <Text>Loaded stats</Text>
          </ScreenTemplate.Section>
          <ScreenTemplate.Section
            state={{ onRetry, status: ScreenSectionStatusEnum.ERROR }}
          >
            <Text>Loaded list</Text>
          </ScreenTemplate.Section>
        </ScreenTemplate.Content>
      )
    })

    expect(screen.getByLabelText(translation.common.loading)).toBeTruthy()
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
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <ScreenTemplate.Content>
          <ScreenTemplate.Section
            state={{ status: ScreenSectionStatusEnum.READY }}
          >
            <Text>Search</Text>
          </ScreenTemplate.Section>
          <ScreenTemplate.Section
            state={{
              message: 'Try another word',
              status: ScreenSectionStatusEnum.EMPTY,
              title: 'No results'
            }}
          >
            <Text>Results</Text>
          </ScreenTemplate.Section>
        </ScreenTemplate.Content>
      )
    })

    expect(screen.getByText('Search')).toBeTruthy()
    expect(screen.getByRole('header')).toBe(screen.getByText('No results'))
    expect(screen.getByText('Try another word')).toBeTruthy()
    expect(screen.queryByText('Results')).toBeNull()
  })

  test('elevates the header once the content scrolls', () => {
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <ScreenTemplate.Root>
          <ScreenTemplate.Header backLabel="Back" title="Items" />
          <ScreenTemplate.Content>
            <Text>Body</Text>
          </ScreenTemplate.Content>
        </ScreenTemplate.Root>
      )
    })
    expect(headerRootStyle()).not.toHaveProperty('borderBottomWidth')

    const scroller = (screen.getByText('Body') as unknown as IHostNode)
      .parentElement as unknown as Element
    fireEvent.scroll(scroller, { target: { scrollTop: SCROLLED_Y } })

    expect(headerRootStyle()).toEqual(
      expect.objectContaining({ borderBottomWidth: 1 })
    )
  })

  test('leaves room for a docked nav only when asked', () => {
    const contentStyle = (text: string) =>
      JSON.parse(
        (
          screen.getByText(text) as unknown as IHostNode
        ).parentElement?.getAttribute('data-content-style') ?? '{}'
      )
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <>
          <ScreenTemplate.Root>
            <ScreenTemplate.Content>
              <Text>Plain</Text>
            </ScreenTemplate.Content>
          </ScreenTemplate.Root>
          <ScreenTemplate.Root>
            <ScreenTemplate.Content dockClearance>
              <Text>Docked</Text>
            </ScreenTemplate.Content>
          </ScreenTemplate.Root>
        </>
      )
    })

    expect(contentStyle('Plain').paddingBottom).not.toBe(
      SCREEN_TEMPLATE_DOCK_CLEARANCE
    )
    expect(contentStyle('Docked').paddingBottom).toBe(
      SCREEN_TEMPLATE_DOCK_CLEARANCE
    )
  })
})
