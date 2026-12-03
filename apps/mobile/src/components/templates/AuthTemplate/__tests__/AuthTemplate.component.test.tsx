import { AuthFieldKindEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { AuthTemplate } from '@/components/templates/AuthTemplate'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

const renderSignIn = ({ withSocial }: { withSocial: boolean }) => {
  const onSubmit = vi.fn()
  const onEmailChange = vi.fn()
  renderWithI18n({
    ui: (
      <AuthTemplate
        brandLabel="Acme"
        fields={[
          {
            id: 'email',
            kind: AuthFieldKindEnum.EMAIL,
            label: 'Email',
            onChangeValue: onEmailChange,
            value: ''
          },
          {
            id: 'password',
            kind: AuthFieldKindEnum.PASSWORD,
            label: 'Password',
            onChangeValue: vi.fn(),
            value: ''
          }
        ]}
        hidePasswordLabel="Hide password"
        onSubmit={onSubmit}
        showPasswordLabel="Show password"
        social={
          withSocial
            ? {
                dividerLabel: 'or',
                label: 'Continue with Google',
                loadingLabel: 'Connecting'
              }
            : undefined
        }
        submitLabel="Sign in"
        title="Welcome back"
      />
    )
  })
  return { onEmailChange, onSubmit }
}

describe('AuthTemplate (mobile)', () => {
  test('renders one field per entry and submits the form', () => {
    const { onSubmit } = renderSignIn({ withSocial: false })

    expect(screen.getByText('Email')).toBeTruthy()
    expect(screen.getByText('Password')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(screen.queryByText('Continue with Google')).toBeNull()
  })

  test('offers the other provider under a divider when asked', () => {
    renderSignIn({ withSocial: true })

    expect(screen.getByText('Continue with Google')).toBeTruthy()
    expect(screen.getByText('or')).toBeTruthy()
  })
})
