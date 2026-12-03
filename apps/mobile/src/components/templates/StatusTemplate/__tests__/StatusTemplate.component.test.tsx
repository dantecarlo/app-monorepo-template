import { StatusTemplateToneEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { StatusTemplate } from '@/components/templates/StatusTemplate'
import { renderWithI18n } from '@/test/i18n.helper'
import { fireEvent, screen } from '@/test/test.helper'

describe('StatusTemplate (mobile)', () => {
  test('a wall offers its primary action and no way back', () => {
    const onUpdate = vi.fn()
    renderWithI18n({
      ui: (
        <StatusTemplate
          message="This version is no longer supported."
          primaryAction={{ label: 'Update', onPress: onUpdate }}
          title="Update required"
          tone={StatusTemplateToneEnum.WALL}
        />
      )
    })

    expect(screen.getByRole('header')).toBe(
      screen.getByText('Update required')
    )
    fireEvent.click(screen.getByRole('button', { name: 'Update' }))
    expect(onUpdate).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  test('a success offers its secondary action too', () => {
    const onUndo = vi.fn()
    renderWithI18n({
      ui: (
        <StatusTemplate
          message="Your changes were saved."
          primaryAction={{ label: 'Done', onPress: vi.fn() }}
          secondaryAction={{ label: 'Undo', onPress: onUndo }}
          title="Saved"
          tone={StatusTemplateToneEnum.SUCCESS}
        />
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onUndo).toHaveBeenCalledOnce()
  })
})
