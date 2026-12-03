import { describe, expect, test, vi } from 'vitest'

import { Button } from '@/components/ui/Button/Button.component'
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
            <Button onPress={onPress}>{`${tone} action`}</Button>
          }
          title={`${tone} title`}
          tone={tone}
        />
      )

      expect(screen.getByRole('header')).toBe(
        screen.getByText(`${tone} title`)
      )
      expect(screen.getByText(`${tone} message`)).toBeTruthy()
      fireEvent.click(
        screen.getByRole('button', { name: `${tone} action` })
      )
      expect(onPress).toHaveBeenCalledOnce()
      unmount()
    }
  })

  test('announces an error as an alert', () => {
    render(<StatusMessage title="Failed" tone="error" />)
    expect(screen.getByRole('alert')).toBeTruthy()
  })
})
