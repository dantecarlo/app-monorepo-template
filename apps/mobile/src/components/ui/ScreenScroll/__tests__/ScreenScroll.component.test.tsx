import { describe, expect, test, vi } from 'vitest'

import { ScreenScroll } from '@/components/ui/ScreenScroll/ScreenScroll.component'
import { Text } from '@/components/ui/Text/Text.component'
import { REFRESH_CONTROL_LABEL } from '@/test/mocks/react-native.constant'
import { fireEvent, render, screen } from '@/test/test.helper'

// The host node of the RN mock, read through its parent: the scroll view.
interface IHostNode {
  parentElement: IHostNode | null
}

const CONTENT = 'Scrolled content'
const SCROLLED_Y = 24

describe('ScreenScroll', () => {
  test('renders its children', () => {
    render(
      <ScreenScroll>
        <Text>{CONTENT}</Text>
      </ScreenScroll>
    )

    expect(screen.getByText(CONTENT)).toBeTruthy()
  })

  test('calls its refresh when the content is pulled', () => {
    const onRefresh = vi.fn()
    render(
      <ScreenScroll onRefresh={onRefresh}>
        <Text>{CONTENT}</Text>
      </ScreenScroll>
    )

    fireEvent.click(
      screen.getByRole('button', { name: REFRESH_CONTROL_LABEL })
    )

    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  test('offers no pull-to-refresh without a refresh', () => {
    render(
      <ScreenScroll>
        <Text>{CONTENT}</Text>
      </ScreenScroll>
    )

    expect(
      screen.queryByRole('button', { name: REFRESH_CONTROL_LABEL })
    ).toBeNull()
  })

  test('reports whether the content left its top', () => {
    const onScrolledChange = vi.fn()
    render(
      <ScreenScroll onScrolledChange={onScrolledChange}>
        <Text>{CONTENT}</Text>
      </ScreenScroll>
    )
    const scroller = (screen.getByText(CONTENT) as unknown as IHostNode)
      .parentElement as unknown as Element

    fireEvent.scroll(scroller, { target: { scrollTop: SCROLLED_Y } })

    expect(onScrolledChange).toHaveBeenLastCalledWith(true)
  })
})
