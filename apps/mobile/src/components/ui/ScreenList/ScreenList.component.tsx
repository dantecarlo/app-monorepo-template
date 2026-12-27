import { COLORS } from '@app/tokens'
import { DataStatusEnum } from '@app/ui-contracts'
import { FlatList, RefreshControl } from 'react-native'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary/AsyncBoundary.component'
import {
  SCREEN_LIST_KEYBOARD_TAPS,
  SCREEN_LIST_SCROLL_THROTTLE
} from '@/components/ui/ScreenList/ScreenList.constant'
import type { IScreenListProps } from '@/components/ui/ScreenList/ScreenList.type'

// A list of a screen: its header stays, its items show while the data is
// ready or refreshing, and any other data state renders under the header in
// their place. A refresh, when passed, is a pull.
export const ScreenList = <TItem,>({
  contentStyle,
  header,
  items,
  keyOf,
  onRefresh,
  onScrolledChange,
  renderItem,
  state
}: IScreenListProps<TItem>) => {
  const showsItems =
    state.status === DataStatusEnum.READY ||
    state.status === DataStatusEnum.REFRESHING

  return (
    <FlatList
      ListEmptyComponent={
        <AsyncBoundary state={state}>{null}</AsyncBoundary>
      }
      ListHeaderComponent={<>{header}</>}
      contentContainerStyle={contentStyle}
      data={showsItems ? items : []}
      keyExtractor={keyOf}
      keyboardShouldPersistTaps={SCREEN_LIST_KEYBOARD_TAPS}
      onScroll={(event) =>
        onScrolledChange?.(event.nativeEvent.contentOffset.y > 0)
      }
      refreshControl={
        onRefresh === undefined ? undefined : (
          <RefreshControl
            onRefresh={onRefresh}
            refreshing={state.status === DataStatusEnum.REFRESHING}
            tintColor={COLORS.accent}
          />
        )
      }
      renderItem={({ item }) => renderItem(item)}
      scrollEventThrottle={SCREEN_LIST_SCROLL_THROTTLE}
    />
  )
}
