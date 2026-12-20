import { describe, expect, test } from 'vitest'

import { AuthField } from '@/components/ui/AuthField/AuthField.component'
import { host } from '@/test/hostNode.helper'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('AuthField', () => {
  test('is exported as a function', () => {
    expect(typeof AuthField).toBe('function')
  })

  test('names the input by its label', () => {
    render(
      <AuthField
        hidePasswordLabel="Hide password"
        label="Email"
        showPasswordLabel="Show password"
      />
    )

    expect(screen.getByRole('textbox', { name: 'Email' })).toBeTruthy()
  })

  test('masks a password until the reveal button is pressed', () => {
    render(
      <AuthField
        hidePasswordLabel="Hide password"
        isPassword
        label="Password"
        showPasswordLabel="Show password"
      />
    )
    const input = host({ node: screen.getByLabelText('Password') })

    expect(input.getAttribute('type')).toBe('password')
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input.getAttribute('type')).toBe('text')
    expect(
      screen.getByRole('button', { name: 'Hide password' })
    ).toBeTruthy()
  })
})
