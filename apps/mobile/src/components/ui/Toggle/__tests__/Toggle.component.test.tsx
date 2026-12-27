import { describe, expect, test } from 'vitest'

import { Toggle } from '@/components/ui/Toggle/Toggle.component'
import { GRADIENT_COLORS } from '@/components/ui/Toggle/Toggle.style'
import { host } from '@/test/hostNode.helper'
import { render, screen } from '@/test/test.helper'

const trackColorsOf = ({ node }: { node: unknown }) =>
  host({ node }).firstElementChild?.getAttribute('data-colors') ?? null

describe('Toggle', () => {
  test('is exported as a function', () => {
    expect(typeof Toggle).toBe('function')
  })

  test('paints its track with the accent gradient only while on', () => {
    render(
      <>
        <Toggle
          accessibilityLabel="On"
          onValueChange={() => undefined}
          value
        />
        <Toggle
          accessibilityLabel="Off"
          onValueChange={() => undefined}
          value={false}
        />
      </>
    )

    expect(
      JSON.parse(
        trackColorsOf({
          node: screen.getByRole('switch', { name: 'On' })
        }) ?? '[]'
      )
    ).toEqual(GRADIENT_COLORS)
    expect(
      trackColorsOf({ node: screen.getByRole('switch', { name: 'Off' }) })
    ).toBeNull()
  })
})
