import { afterEach, describe, expect, test } from 'vitest'
import { axe } from 'vitest-axe'

import { Toast } from '@/components/Toast/Toast.component'
import { useToastStore } from '@/stores/toast.store'
import { renderWithIntl } from '@/test/intl.helper'
import { act, screen } from '@/test/test.helper'

const seed = ({ message }: { message: string }): void =>
  useToastStore.setState({
    toasts: [{ id: '1', message, variant: 'success' }]
  })

describe('Toast (container)', () => {
  afterEach(() => {
    useToastStore.setState({ toasts: [] })
  })

  test('renders a toast message from the store', () => {
    seed({ message: 'Saved successfully' })
    renderWithIntl({ ui: <Toast /> })
    expect(screen.getByText('Saved successfully')).toBeInTheDocument()
  })

  test('has no accessibility violations', async () => {
    seed({ message: 'Saved successfully' })
    const { container } = renderWithIntl({ ui: <Toast /> })
    expect(await axe(container)).toHaveNoViolations()
  })

  test('removes a toast when its dismiss button is pressed', () => {
    seed({ message: 'Saved successfully' })
    renderWithIntl({ ui: <Toast /> })
    act(() => {
      screen.getByRole('button', { name: 'Dismiss' }).click()
    })
    expect(
      screen.queryByText('Saved successfully')
    ).not.toBeInTheDocument()
  })
})
