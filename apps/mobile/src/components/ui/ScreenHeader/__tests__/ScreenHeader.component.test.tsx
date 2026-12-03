import { describe, expect, test } from 'vitest'

import { ScreenHeader } from '@/components/ui/ScreenHeader/ScreenHeader.component'
import { render, screen } from '@/test/test.helper'

// The mobile tests run without the DOM lib: this is the part of a rendered
// host element they read.
interface IHostNode {
  getAttribute: (name: string) => string | null
  parentElement: IHostNode | null
}

describe('ScreenHeader', () => {
  test('is exported as a function', () => {
    expect(typeof ScreenHeader).toBe('function')
  })

  test('marks its title as a header', () => {
    render(<ScreenHeader backLabel="Back" title="Items" />)

    expect(screen.getByRole('header')).toBe(screen.getByText('Items'))
  })

  test('applies the elevated variant', () => {
    render(<ScreenHeader backLabel="Back" elevated title="Items" />)
    const root = (screen.getByRole('header') as unknown as IHostNode)
      .parentElement

    expect(JSON.parse(root?.getAttribute('data-style') ?? '{}')).toEqual(
      expect.objectContaining({ borderBottomWidth: 1 })
    )
  })
})
