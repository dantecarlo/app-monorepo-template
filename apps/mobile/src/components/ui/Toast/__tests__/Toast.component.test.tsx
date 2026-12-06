import { LanguageEnum, resources } from '@app/i18n'
import { describe, expect, test, vi } from 'vitest'

import { Toast } from '@/components/ui/Toast/Toast.component'
import type { IToast } from '@/constants/toast.type'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen, within } from '@/test/test.helper'

const FAILED: IToast = {
  id: '1',
  message: 'Could not load',
  variant: 'error'
}

describe('Toast (mobile)', () => {
  test('renders each toast it is given as an alert', () => {
    renderWithI18n({ ui: <Toast onDismiss={vi.fn()} toasts={[FAILED]} /> })
    expect(
      within(screen.getByRole('alert')).getByText('Could not load')
    ).toBeTruthy()
  })

  test('renders nothing when it is given no toasts', () => {
    renderWithI18n({ ui: <Toast onDismiss={vi.fn()} toasts={[]} /> })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('hands the dismissed toast to onDismiss', () => {
    const onDismiss = vi.fn()
    renderWithI18n({
      ui: <Toast onDismiss={onDismiss} toasts={[FAILED]} />
    })

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

    expect(onDismiss).toHaveBeenCalledExactlyOnceWith({ id: FAILED.id })
  })

  test('labels the dismiss control in the active language', () => {
    renderWithI18n({
      language: LanguageEnum.ES,
      ui: <Toast onDismiss={vi.fn()} toasts={[FAILED]} />
    })

    expect(
      screen.getByRole('button', {
        name: resources[LanguageEnum.ES].translation.common.dismiss
      })
    ).toBeTruthy()
  })
})
