import { LanguageEnum, resources } from '@app/i18n'
import { DataStatusEnum, ScreenFooterVariantEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { SCREEN_TEMPLATE_FLOATING_CLEARANCE } from '@/components/templates/ScreenTemplate/ScreenTemplate.constant'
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

// The content style of the scroll view that holds a text.
const contentStyleOf = (text: string) =>
  JSON.parse(
    (
      screen.getByText(text) as unknown as IHostNode
    ).parentElement?.getAttribute('data-content-style') ?? '{}'
  )

describe('ScreenTemplate', () => {
  test('renders the header and the content', () => {
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <ScreenTemplate.Root>
          <ScreenTemplate.Header backLabel="Back" title="Items" />
          <ScreenTemplate.Content>
            <Text>First item</Text>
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

  test('a floating footer leaves room under the content', () => {
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <>
          <ScreenTemplate.Root>
            <ScreenTemplate.Content>
              <Text>Plain</Text>
            </ScreenTemplate.Content>
            <ScreenTemplate.Footer>
              <Button>Save</Button>
            </ScreenTemplate.Footer>
          </ScreenTemplate.Root>
          <ScreenTemplate.Root>
            <ScreenTemplate.Content>
              <Text>Under the nav</Text>
            </ScreenTemplate.Content>
            <ScreenTemplate.Footer
              variant={ScreenFooterVariantEnum.FLOATING}
            >
              <Button>Home</Button>
            </ScreenTemplate.Footer>
          </ScreenTemplate.Root>
        </>
      )
    })

    expect(contentStyleOf('Plain').paddingBottom).not.toBe(
      SCREEN_TEMPLATE_FLOATING_CLEARANCE
    )
    expect(contentStyleOf('Under the nav').paddingBottom).toBe(
      SCREEN_TEMPLATE_FLOATING_CLEARANCE
    )
    expect(screen.getByRole('button', { name: 'Home' })).toBeTruthy()
  })

  test('a list renders its data state under its header', () => {
    const onRetry = vi.fn()
    renderWithI18n({
      language: LanguageEnum.EN,
      ui: (
        <ScreenTemplate.Root>
          <ScreenTemplate.List
            header={<Text>Search</Text>}
            items={['First item']}
            keyOf={(item) => item}
            renderItem={(item) => <Text>{item}</Text>}
            state={{ onRetry, status: DataStatusEnum.ERROR }}
          />
        </ScreenTemplate.Root>
      )
    })

    expect(screen.getByText('Search')).toBeTruthy()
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
})
