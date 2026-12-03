import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

export interface IScreenScrollProps {
  children: ReactNode
  /** Positioning only: the padding, gap and width of the content. */
  contentStyle?: StyleProp<ViewStyle>
  /** Pull-to-refresh, offered only when it is passed. */
  onRefresh?: () => void
  /** Whether the content left its top, as it scrolls. */
  onScrolledChange?: (isScrolled: boolean) => void
  refreshing?: boolean
}
