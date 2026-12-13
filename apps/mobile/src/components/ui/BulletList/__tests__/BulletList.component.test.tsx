import { colors, radius, spacing } from '@app/tokens'
import { describe, expect, test } from 'vitest'

import { BulletList } from '@/components/ui/BulletList/BulletList.component'
import { host } from '@/test/hostNode.helper'
import { render, screen } from '@/test/test.helper'

const styleOf = ({ node }: { node: unknown }) =>
  JSON.parse(host({ node }).getAttribute('data-style') ?? '{}')

const ITEMS = ['A web app', 'A mobile app', 'One contract']

describe('BulletList', () => {
  test('renders each item, in order, behind an accent dot', () => {
    const { container } = render(<BulletList items={ITEMS} />)
    const root = host({ node: container }).firstElementChild
    const entries = Array.from(root?.children ?? [])

    expect(entries.map((entry) => entry.children[1])).toEqual(
      ITEMS.map((item) => screen.getByText(item))
    )
    entries.forEach((entry) => {
      expect(
        styleOf({ node: entry.firstElementChild?.firstElementChild })
      ).toEqual({
        backgroundColor: colors.accent,
        borderRadius: radius.full,
        height: spacing.sm,
        width: spacing.sm
      })
    })
  })
})
