import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

vi.mock('@/lib/routing', async () =>
  (await import('@/test/routing.helper')).createRoutingDouble()
)

vi.mock('@/lib/auth/authGateway.adapter', () => ({
  getAuthGateway: () => ({ signIn: vi.fn() })
}))

vi.mock('@/components/ThemeProvider/useTheme.hook', () => ({
  useTheme: () => ({ setTheme: vi.fn(), theme: 'dark' })
}))

vi.mock('@/components/ui/Image/Image.component', () => ({
  Image: ({ alt, src }: { alt: string; src: string }) => (
    <img alt={alt} src={src} />
  )
}))

import { AuthFieldKindEnum } from '@app/ui-contracts'

import { AuthTemplate } from '@/components/templates/AuthTemplate'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

const renderSignIn = ({ withSocial }: { withSocial: boolean }) => {
  const onSubmit = vi.fn()
  const onEmailChange = vi.fn()
  const view = renderWithIntl({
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
  return { onEmailChange, onSubmit, view }
}

describe('AuthTemplate', () => {
  test('renders one field per entry and submits the form', () => {
    const { onSubmit } = renderSignIn({ withSocial: false })

    expect(screen.getByLabelText('Email')).toBeTruthy()
    expect(screen.getByLabelText('Password')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' })
    ).toBeNull()
  })

  test('has no accessibility violations', async () => {
    const { view } = renderSignIn({ withSocial: true })
    expect(await axe(view.container)).toHaveNoViolations()
  })

  test('maps each field kind to its input and hands on the typed value', () => {
    const { onEmailChange } = renderSignIn({ withSocial: false })

    const email = screen.getByLabelText('Email')
    expect(email.getAttribute('type')).toBe('email')
    expect(screen.getByLabelText('Password').getAttribute('type')).toBe(
      'password'
    )
    fireEvent.change(email, { target: { value: 'user@example.com' } })
    expect(onEmailChange).toHaveBeenCalledWith('user@example.com')
  })

  test('offers the other provider under a divider when asked', () => {
    renderSignIn({ withSocial: true })
    expect(
      screen.getByRole('button', { name: 'Continue with Google' })
    ).toBeTruthy()
    expect(screen.getByText('or')).toBeTruthy()
  })
})
