import { afterEach, describe, expect, test } from 'vitest'

import { Toast } from '@/components/Toast/Toast.component'
import { useToastStore } from '@/stores/toast.store'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen, within } from '@/test/test.helper'

const seed = (): void =>
  useToastStore.setState({
    toasts: [{ id: '1', message: 'Could not load', variant: 'error' }]
  })

describe('Toast (mobile container)', () => {
  afterEach(() => {
    useToastStore.setState({ toasts: [] })
  })

  test('removes a toast when its dismiss control is pressed', () => {
    seed()
    renderWithI18n({ ui: <Toast /> })
    expect(
      within(screen.getByRole('alert')).getByText('Could not load')
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

    expect(screen.queryByText('Could not load')).toBeNull()
  })
})
