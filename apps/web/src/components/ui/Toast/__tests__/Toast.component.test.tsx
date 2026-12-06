import { LanguageEnum, resources } from '@app/i18n'
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { Toast } from '@/components/ui/Toast/Toast.component'
import type { IToast } from '@/constants/toast.type'
import { renderWithIntl } from '@/test/intl.helper'
import { screen } from '@/test/test.helper'

const SAVED: IToast = {
  id: '1',
  message: 'Saved successfully',
  variant: 'success'
}

describe('Toast', () => {
  test('renders the toasts it is given', () => {
    renderWithIntl({ ui: <Toast onDismiss={vi.fn()} toasts={[SAVED]} /> })
    expect(screen.getByText('Saved successfully')).toBeInTheDocument()
  })

  test('has no accessibility violations', async () => {
    const { container } = renderWithIntl({
      ui: <Toast onDismiss={vi.fn()} toasts={[SAVED]} />
    })
    expect(await axe(container)).toHaveNoViolations()
  })

  test('renders an empty live region when there are no toasts', () => {
    renderWithIntl({ ui: <Toast onDismiss={vi.fn()} toasts={[]} /> })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  test('hands the dismissed toast to onDismiss', () => {
    const onDismiss = vi.fn()
    renderWithIntl({
      ui: <Toast onDismiss={onDismiss} toasts={[SAVED]} />
    })
    screen.getByRole('button', { name: 'Dismiss' }).click()
    expect(onDismiss).toHaveBeenCalledExactlyOnceWith({ id: SAVED.id })
  })

  test('labels the dismiss button in the active language', () => {
    renderWithIntl({
      locale: LanguageEnum.ES,
      ui: <Toast onDismiss={vi.fn()} toasts={[SAVED]} />
    })

    expect(
      screen.getByRole('button', {
        name: resources[LanguageEnum.ES].translation.common.dismiss
      })
    ).toBeInTheDocument()
  })
})
