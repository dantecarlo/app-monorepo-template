import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { AuthField } from '@/components/ui/AuthField/AuthField.component'

describe('AuthField', () => {
  test('renders label when provided', () => {
    render(
      <AuthField
        hidePasswordLabel="Hide"
        id="email"
        label="Email"
        showPasswordLabel="Show"
      />
    )
    expect(screen.getByText('Email')).toBeTruthy()
  })

  test('renders helper text when provided', () => {
    render(
      <AuthField
        helperText="Enter your email"
        hidePasswordLabel="Hide"
        id="email"
        showPasswordLabel="Show"
      />
    )
    expect(screen.getByText('Enter your email')).toBeTruthy()
  })

  test('describes the input by its helper text, with an id or without one', () => {
    render(
      <>
        <AuthField
          helperText="Enter your email"
          hidePasswordLabel="Hide"
          id="email"
          label="Email"
          showPasswordLabel="Show"
        />
        <AuthField
          helperText="Enter your name"
          hidePasswordLabel="Hide"
          placeholder="Name"
          showPasswordLabel="Show"
        />
      </>
    )

    expect(
      screen.getByRole('textbox', { name: 'Email' })
    ).toHaveAccessibleDescription('Enter your email')
    expect(
      screen.getByPlaceholderText('Name')
    ).toHaveAccessibleDescription('Enter your name')
  })

  test('marks the input invalid only while the field has an error', () => {
    const field = ({ isError }: { isError: boolean }) => (
      <AuthField
        hidePasswordLabel="Hide"
        id="email"
        isError={isError}
        label="Email"
        showPasswordLabel="Show"
      />
    )
    const { rerender } = render(field({ isError: true }))
    const input = screen.getByRole('textbox', { name: 'Email' })

    expect(input).toBeInvalid()
    expect(input).not.toHaveAttribute('aria-describedby')

    rerender(field({ isError: false }))

    expect(input).toBeValid()
  })

  test('shows password reveal button when isPassword is true', () => {
    render(
      <AuthField
        hidePasswordLabel="Hide password"
        id="password"
        isPassword
        showPasswordLabel="Show password"
      />
    )
    expect(
      screen.getByRole('button', { name: 'Show password' })
    ).toBeTruthy()
  })

  test('keeps a password masked whatever type it is handed', () => {
    render(
      <AuthField
        hidePasswordLabel="Hide password"
        id="password"
        isPassword
        label="Password"
        showPasswordLabel="Show password"
        type={undefined}
      />
    )
    expect(screen.getByLabelText('Password').getAttribute('type')).toBe(
      'password'
    )
  })

  test('toggles reveal button label on click', () => {
    render(
      <AuthField
        hidePasswordLabel="Hide password"
        id="password"
        isPassword
        showPasswordLabel="Show password"
      />
    )
    const toggle = screen.getByRole('button', { name: 'Show password' })
    fireEvent.click(toggle)
    expect(
      screen.getByRole('button', { name: 'Hide password' })
    ).toBeTruthy()
  })

  test('is exported as a function', () => {
    expect(typeof AuthField).toBe('function')
  })
})
