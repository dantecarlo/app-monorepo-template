import type { ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'

import { host } from '@/test/hostNode.helper'
import { render, screen } from '@/test/test.helper'

// Every prop the gradient primitive receives, as JSON, so the test reads what
// the block handed it.
vi.mock('expo-linear-gradient', async () => {
  const { createElement } = await import('react')
  return {
    LinearGradient: ({
      children,
      ...props
    }: {
      accessibilityLabel?: string
      children?: ReactNode
    }) =>
      createElement(
        'div',
        {
          'aria-label': props.accessibilityLabel,
          'data-props': JSON.stringify(props)
        },
        children
      )
  }
})

import { Gradient } from '@/components/ui/Gradient/Gradient.component'

describe('Gradient', () => {
  test('hands its stops, its direction and its style to the gradient, behind its children', () => {
    render(
      <Gradient
        accessibilityLabel="Badge"
        colors={['#000000', '#FFFFFF']}
        end={{ x: 1, y: 0 }}
        start={{ x: 0, y: 0 }}
        style={{ height: 10 }}
      >
        <span>T</span>
      </Gradient>
    )
    const gradient = screen.getByLabelText('Badge')

    expect(
      JSON.parse(
        host({ node: gradient }).getAttribute('data-props') ?? '{}'
      )
    ).toEqual({
      accessibilityLabel: 'Badge',
      colors: ['#000000', '#FFFFFF'],
      end: { x: 1, y: 0 },
      start: { x: 0, y: 0 },
      style: { height: 10 }
    })
    expect(host({ node: screen.getByText('T') }).parentElement).toBe(
      gradient
    )
  })
})
