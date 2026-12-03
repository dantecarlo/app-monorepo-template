import { StatusTemplateToneEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { StatusTemplate } from '@/components/templates/StatusTemplate'
import { renderWithIntl } from '@/test/intl.helper'
import { fireEvent, screen } from '@/test/test.helper'

describe('StatusTemplate', () => {
  test('a wall offers its primary action and no way back', () => {
    const onUpdate = vi.fn()
    renderWithIntl({
      ui: (
        <StatusTemplate
          message="This version is no longer supported."
          primaryAction={{ label: 'Update', onPress: onUpdate }}
          title="Update required"
          tone={StatusTemplateToneEnum.WALL}
        />
      )
    })

    expect(
      screen.getByRole('heading', { name: 'Update required' })
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Update' }))
    expect(onUpdate).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  test('has no accessibility violations', async () => {
    const view = renderWithIntl({
      ui: (
        <StatusTemplate
          message="Your changes were saved."
          primaryAction={{ label: 'Done', onPress: vi.fn() }}
          secondaryAction={{ label: 'Undo', onPress: vi.fn() }}
          title="Saved"
          tone={StatusTemplateToneEnum.SUCCESS}
        />
      )
    })
    expect(await axe(view.container)).toHaveNoViolations()
  })

  test('a success offers its secondary action too', () => {
    const onUndo = vi.fn()
    renderWithIntl({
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
