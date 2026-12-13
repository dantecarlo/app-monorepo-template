import { colors, fontSize, spacing } from '@app/tokens'
import { describe, expect, test } from 'vitest'

import { Divider } from '@/components/ui/Divider/Divider.component'
import { host } from '@/test/hostNode.helper'
import type { IHostNode } from '@/test/hostNode.type'
import { render, screen } from '@/test/test.helper'

const styleOf = ({ node }: { node: unknown }) =>
  JSON.parse(host({ node }).getAttribute('data-style') ?? '{}')

const HAIRLINE_RULE = {
  backgroundColor: colors.divider,
  flex: 1,
  height: 1
}

describe('Divider', () => {
  test('renders the label between two rules', () => {
    const { container } = render(
      <Divider label="or" style={{ marginVertical: spacing.lg }} />
    )
    const root = host({ node: container }).firstElementChild as IHostNode
    const [before, label, after] = Array.from(root.children)

    expect(styleOf({ node: root })).toEqual({
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
      marginVertical: spacing.lg
    })
    expect(label).toBe(screen.getByText('or'))
    expect(styleOf({ node: label })).toMatchObject({
      color: colors.text.tertiary,
      fontSize: fontSize.caption.size
    })
    expect(styleOf({ node: before })).toEqual(HAIRLINE_RULE)
    expect(styleOf({ node: after })).toEqual(HAIRLINE_RULE)
  })

  test('renders a single rule without a label', () => {
    const { container } = render(<Divider />)
    const root = host({ node: container }).firstElementChild as IHostNode

    expect(root.children).toHaveLength(1)
    expect(styleOf({ node: root.children[0] })).toEqual(HAIRLINE_RULE)
  })
})
