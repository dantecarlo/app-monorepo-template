import { DEFAULT_LANGUAGE, resources } from '@app/i18n'
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { ScreenList } from '@/components/ui/ScreenList/ScreenList.component'
import { Text } from '@/components/ui/Text/Text.component'
import { renderWithI18n } from '@/test/i18n.helper'
import { REFRESH_CONTROL_LABEL } from '@/test/mocks/react-native.constant'
import { fireEvent, screen } from '@/test/test.helper'

const english = resources[DEFAULT_LANGUAGE].translation
const HEADER = 'Search items'
const ITEMS = ['Alpha', 'Beta']

const renderList = ({
  onRefresh,
  state
}: {
  onRefresh?: () => void
  state: Parameters<typeof ScreenList<string>>[0]['state']
}) =>
  renderWithI18n({
    language: DEFAULT_LANGUAGE,
    ui: (
      <ScreenList
        header={<Text>{HEADER}</Text>}
        items={ITEMS}
        keyOf={(item) => item}
        onRefresh={onRefresh}
        renderItem={(item) => <Text>{item}</Text>}
        state={state}
      />
    )
  })

describe('ScreenList', () => {
  test('renders its header and each item while the data is ready', () => {
    renderList({ state: { status: DataStatusEnum.READY } })

    expect(screen.getByText(HEADER)).toBeTruthy()
    expect(screen.getByText('Alpha')).toBeTruthy()
    expect(screen.getByText('Beta')).toBeTruthy()
  })

  test('keeps its header while its data state renders in place of the items', () => {
    renderList({ state: { status: DataStatusEnum.EMPTY } })

    expect(screen.getByText(HEADER)).toBeTruthy()
    expect(
      screen.getByText(english.components.emptyState.title)
    ).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
  })

  test('calls its refresh when the list is pulled', () => {
    const onRefresh = vi.fn()
    renderList({ onRefresh, state: { status: DataStatusEnum.READY } })

    fireEvent.click(
      screen.getByRole('button', { name: REFRESH_CONTROL_LABEL })
    )

    expect(onRefresh).toHaveBeenCalledTimes(1)
  })
})
