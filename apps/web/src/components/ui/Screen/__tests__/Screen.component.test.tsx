import { describe, expect, test } from 'vitest'
import { axe } from 'vitest-axe'

import { Screen } from '@/components/ui/Screen/Screen.component'
import { render, screen } from '@/test/test.helper'

describe('Screen', () => {
  test('paints the base background behind its children', () => {
    render(
      <Screen className="relative z-10">
        <p>Body</p>
      </Screen>
    )
    const surface = screen.getByText('Body').parentElement as HTMLElement

    expect(surface.className.split(' ').sort()).toEqual(
      ['bg-bg-base', 'min-h-screen', 'relative', 'z-10'].sort()
    )
  })

  test('has no accessibility violations', async () => {
    const { container } = render(
      <Screen>
        <p>Body</p>
      </Screen>
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  test('pads the safe area only when asked', () => {
    render(
      <>
        <Screen safeArea>
          <p>Inset</p>
        </Screen>
        <Screen>
          <p>Flush</p>
        </Screen>
      </>
    )
    const surfaceOf = ({ text }: { text: string }) =>
      screen.getByText(text).parentElement as HTMLElement

    expect(surfaceOf({ text: 'Inset' }).className).toContain('safe-area')
    expect(surfaceOf({ text: 'Flush' }).className).not.toContain(
      'safe-area'
    )
  })
})
