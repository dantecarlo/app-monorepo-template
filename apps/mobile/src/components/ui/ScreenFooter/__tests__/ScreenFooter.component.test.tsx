import { describe, expect, test } from 'vitest'

import { ScreenFooter } from '@/components/ui/ScreenFooter/ScreenFooter.component'
import { Text } from '@/components/ui/Text/Text.component'
import { render, screen } from '@/test/test.helper'

describe('ScreenFooter', () => {
  test('renders its children', () => {
    render(
      <ScreenFooter>
        <Text>Continue</Text>
      </ScreenFooter>
    )
    expect(screen.getByText('Continue')).toBeTruthy()
  })
})
