import { colors } from '@app/tokens'
import { RefreshControl, ScrollView } from 'react-native'

import { SCREEN_SCROLL_THROTTLE } from '@/components/ui/ScreenScroll/ScreenScroll.constant'
import { SCREEN_SCROLL_STYLES as styles } from '@/components/ui/ScreenScroll/ScreenScroll.style'
import type { IScreenScrollProps } from '@/components/ui/ScreenScroll/ScreenScroll.type'

// The scroll of a screen: it reports whether the content left its top and,
// when a refresh is passed, offers pull-to-refresh.
export const ScreenScroll = ({
  children,
  contentStyle,
  onRefresh,
  onScrolledChange,
  refreshing
}: IScreenScrollProps) => (
  <ScrollView
    contentContainerStyle={contentStyle}
    keyboardShouldPersistTaps="handled"
    onScroll={(event) =>
      onScrolledChange?.(event.nativeEvent.contentOffset.y > 0)
    }
    refreshControl={
      onRefresh === undefined ? undefined : (
        <RefreshControl
          onRefresh={onRefresh}
          refreshing={refreshing === true}
          tintColor={colors.accent}
        />
      )
    }
    scrollEventThrottle={SCREEN_SCROLL_THROTTLE}
    style={styles.root}
  >
    {children}
  </ScrollView>
)
