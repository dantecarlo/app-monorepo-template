import { describe, expect, test } from 'vitest'

import { EmptyState } from '@/components/ui/EmptyState/EmptyState.component'
import { render, screen } from '@/test/test.helper'

describe('EmptyState', () => {
  test('is exported as a function', () => {
    expect(typeof EmptyState).toBe('function')
  })

  test('renders its title through the status message', () => {
    render(<EmptyState message="Nothing yet" title="No items" />)

    expect(screen.getByRole('header')).toBe(screen.getByText('No items'))
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
