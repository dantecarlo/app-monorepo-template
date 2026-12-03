import { colors, radius, spacing } from '@app/tokens'
import { describe, expect, test } from 'vitest'

import { BulletList } from '@/components/ui/BulletList/BulletList.component'
import { render, screen } from '@/test/test.helper'

// The mobile tests run without the DOM lib: this is the part of a rendered
// host element they read.
interface IHostNode {
  children: ArrayLike<IHostNode>
  firstElementChild: IHostNode | null
  getAttribute: (name: string) => string | null
  parentElement: IHostNode | null
}

const host = (node: unknown) => node as IHostNode

const styleOf = (node: unknown) =>
  JSON.parse(host(node).getAttribute('data-style') ?? '{}')

const ITEMS = ['A web app', 'A mobile app', 'One contract']

describe('BulletList', () => {
  test('renders each item, in order, behind an accent dot', () => {
    const { container } = render(<BulletList items={ITEMS} />)
    const root = host(container).firstElementChild as IHostNode
    const entries = Array.from(root.children)

    expect(entries.map((entry) => entry.children[1])).toEqual(
      ITEMS.map((item) => screen.getByText(item))
    )
    for (const entry of entries) {
      expect(styleOf(entry.firstElementChild?.firstElementChild)).toEqual({
        backgroundColor: colors.accent,
        borderRadius: radius.full,
        height: spacing.sm,
        width: spacing.sm
      })
    }
  })
})
