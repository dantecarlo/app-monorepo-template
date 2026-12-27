import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    has: () => false,
    locale: 'en',
    t: ({
      key,
      params: values
    }: {
      key: string
      params?: Record<string, string>
    }) => (values?.name ? `${values.name} ${key}` : key)
  })
}))

vi.mock('@/components/ui/Image/Image.component', () => ({
  Image: ({ alt, src }: { alt: string; src: string }) => (
    <img alt={alt} src={src} />
  )
}))

import { AuthCard } from '@/components/ui/AuthCard/AuthCard.component'
import { render, screen } from '@/test/test.helper'

describe('AuthCard', () => {
  test('renders the brand label', () => {
    render(
      <AuthCard brandLabel="MyApp" title="Sign in">
        <p>form</p>
      </AuthCard>
    )
    expect(screen.getByText('MyApp')).toBeTruthy()
  })

  test('renders the title', () => {
    render(
      <AuthCard brandLabel="MyApp" title="Sign in">
        <p>form</p>
      </AuthCard>
    )
    expect(screen.getByText('Sign in')).toBeTruthy()
  })

  test('renders subtitle when provided', () => {
    render(
      <AuthCard brandLabel="MyApp" subtitle="Welcome back" title="Sign in">
        <p>form</p>
      </AuthCard>
    )
    expect(screen.getByText('Welcome back')).toBeTruthy()
  })

  test('renders children inside the form card', () => {
    render(
      <AuthCard brandLabel="MyApp" title="Sign in">
        <input aria-label="email" />
      </AuthCard>
    )
    expect(screen.getByLabelText('email')).toBeTruthy()
  })

  test('is exported as a function', () => {
    expect(typeof AuthCard).toBe('function')
  })
})
