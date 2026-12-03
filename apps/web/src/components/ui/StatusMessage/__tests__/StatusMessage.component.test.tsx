import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { StatusMessage } from '@/components/ui/StatusMessage/StatusMessage.component'
import { STATUS_MESSAGE_TONE_VARIANTS } from '@/components/ui/StatusMessage/StatusMessage.constant'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('StatusMessage', () => {
  test('renders the heading, the message and the action for each tone', () => {
    for (const tone of STATUS_MESSAGE_TONE_VARIANTS) {
      const onPress = vi.fn()
      const { unmount } = render(
        <StatusMessage
          message={`${tone} message`}
          primaryAction={
            <button onClick={onPress} type="button">
              {`${tone} action`}
            </button>
          }
          title={`${tone} title`}
          tone={tone}
        />
      )

      expect(
        screen.getByRole('heading', { name: `${tone} title` })
      ).toBeTruthy()
      expect(screen.getByText(`${tone} message`)).toBeTruthy()
      fireEvent.click(
        screen.getByRole('button', { name: `${tone} action` })
      )
      expect(onPress).toHaveBeenCalledOnce()
      unmount()
    }
  })

  test('has no accessibility violations', async () => {
    const { container } = render(
      <StatusMessage message="Body" title="Title" tone="empty" />
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  test('announces an error as an alert', () => {
    render(<StatusMessage title="Failed" tone="error" />)
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  test('renders the secondary action beside the primary one', () => {
    render(
      <StatusMessage
        primaryAction={<button type="button">Update</button>}
        secondaryAction={<button type="button">Later</button>}
        title="Update needed"
        tone="wall"
      />
    )
    expect(screen.getByRole('button', { name: 'Later' })).toBeTruthy()
  })
})
