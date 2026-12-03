import { describe, expect, test } from 'vitest'

import { AuthCard } from '@/components/ui/AuthCard/AuthCard.component'
import { Text } from '@/components/ui/Text/Text.component'
import { renderWithI18n } from '@/test/i18n.helper'
import { screen } from '@/test/test.helper'

describe('AuthCard', () => {
  test('is exported as a function', () => {
    expect(typeof AuthCard).toBe('function')
  })

  test('marks its title as a header', () => {
    renderWithI18n({
      ui: (
        <AuthCard brandLabel="Acme" subtitle="Welcome" title="Sign in">
          <Text>Form</Text>
        </AuthCard>
      )
    })

    expect(screen.getByRole('header')).toBe(screen.getByText('Sign in'))
  })
})
