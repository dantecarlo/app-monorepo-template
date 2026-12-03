import { describe, expect, test } from 'vitest'
import { axe } from 'vitest-axe'

import { BulletList } from '@/components/ui/BulletList/BulletList.component'
import { render, screen } from '@/test/test.helper'

const ITEMS = ['A web app', 'A mobile app', 'One contract']

describe('BulletList', () => {
  test('renders each item, in order, as an entry of one list', () => {
    render(<BulletList items={ITEMS} />)

    expect(screen.getByRole('list')).toBeTruthy()
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual(ITEMS)
  })

  test('has no accessibility violations', async () => {
    const { container } = render(<BulletList items={ITEMS} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
