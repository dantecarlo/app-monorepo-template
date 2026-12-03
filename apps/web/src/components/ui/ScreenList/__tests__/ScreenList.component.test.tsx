import { DEFAULT_LANGUAGE, resources } from '@app/i18n'
import type { DataStateType } from '@app/ui-contracts'
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test } from 'vitest'
import { axe } from 'vitest-axe'

import { ScreenList } from '@/components/ui/ScreenList/ScreenList.component'
import { renderWithIntl } from '@/test/intl.helper'
import { screen } from '@/test/test.helper'

const english = resources[DEFAULT_LANGUAGE].translation
const HEADER = 'Search items'
const ITEMS = ['Alpha', 'Beta']

const renderList = ({ state }: { state: DataStateType }) =>
  renderWithIntl({
    ui: (
      <ScreenList
        header={<p>{HEADER}</p>}
        items={ITEMS}
        keyOf={(item) => item}
        renderItem={(item) => <span>{item}</span>}
        state={state}
      />
    )
  })

describe('ScreenList', () => {
  test('renders its header and each item while the data is ready', () => {
    renderList({ state: { status: DataStatusEnum.READY } })

    expect(screen.getByText(HEADER)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(ITEMS.length)
  })

  test('has no accessibility violations', async () => {
    const { container } = renderList({
      state: { status: DataStatusEnum.READY }
    })

    expect(await axe(container)).toHaveNoViolations()
  })

  test('keeps its header while its data state renders in place of the items', () => {
    renderList({ state: { status: DataStatusEnum.EMPTY } })

    expect(screen.getByText(HEADER)).toBeInTheDocument()
    expect(
      screen.getByText(english.components.emptyState.title)
    ).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).toBeNull()
  })
})
