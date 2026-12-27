import { describe, expect, test } from 'vitest'

import { ScreenHeader } from '@/components/ui/ScreenHeader/ScreenHeader.component'
import type { IHostNode } from '@/test/hostNode.type'
import { render, screen } from '@/test/test.helper'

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
