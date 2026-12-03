import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SCREEN_STYLES as styles } from '@/components/ui/Screen/Screen.style'
import type { IScreenProps } from '@/components/ui/Screen/Screen.type'
import { useRootTheme } from '@/lib/theme/useRootTheme.hook'

// The surface a screen renders on: it fills its parent and paints the active
// theme's base.
export const Screen = ({ children, safeArea, style }: IScreenProps) => {
  const { contentBackgroundColor } = useRootTheme()
  const insets = useSafeAreaInsets()

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: contentBackgroundColor },
        safeArea === true && {
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingTop: insets.top
        },
        style
      ]}
    >
      {children}
    </View>
  )
}
