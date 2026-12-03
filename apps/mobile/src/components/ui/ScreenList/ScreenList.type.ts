import type { DataStateType } from '@app/ui-contracts'
import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

export interface IScreenListProps<TItem> {
  /** Positioning only: the padding, gap and width of the list's content. */
  contentStyle?: StyleProp<ViewStyle>
  /** What stays above the items, whatever their state: a search box. */
  header?: ReactNode
  items: TItem[]
  keyOf: (item: TItem) => string
  /** Pull-to-refresh, offered only when it is passed. */
  onRefresh?: () => void
  /** Whether the list left its top, as it scrolls. */
  onScrolledChange?: (isScrolled: boolean) => void
  renderItem: (item: TItem) => ReactNode
  state: DataStateType
}
