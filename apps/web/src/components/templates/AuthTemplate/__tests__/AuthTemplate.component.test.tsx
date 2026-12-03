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

import { AuthTemplate } from '@/components/templates/AuthTemplate'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

const renderSignIn = ({ withSocial }: { withSocial: boolean }) => {
  const onSubmit = vi.fn((event: { preventDefault: () => void }) =>
    event.preventDefault()
  )
  const view = renderWithIntl({
    ui: (
      <AuthTemplate
        brandLabel="Acme"
        fields={[
          {
            id: 'email',
            label: 'Email',
            onChange: vi.fn(),
            type: 'email',
            value: ''
          },
          {
            id: 'password',
            isPassword: true,
            label: 'Password',
            onChange: vi.fn(),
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
  return { onSubmit, view }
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

  test('offers the other provider under a divider when asked', () => {
    renderSignIn({ withSocial: true })
    expect(
      screen.getByRole('button', { name: 'Continue with Google' })
    ).toBeTruthy()
    expect(screen.getByText('or')).toBeTruthy()
  })
})
