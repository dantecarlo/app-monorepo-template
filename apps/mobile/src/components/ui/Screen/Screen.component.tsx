import { KeyboardAvoidingView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { SCREEN_KEYBOARD_BEHAVIOR } from '@/components/ui/Screen/Screen.constant'
import { SCREEN_STYLES as styles } from '@/components/ui/Screen/Screen.style'
import type { IScreenProps } from '@/components/ui/Screen/Screen.type'
import { useRootTheme } from '@/lib/theme/useRootTheme.hook'

// The surface a screen renders on: it fills its parent, paints the active
// theme's base, keeps clear of the device's insets and, when asked, of the
// keyboard. It is the one block that reads the safe area.
export const Screen = ({
  avoidKeyboard,
  children,
  safeArea,
  style
}: IScreenProps) => {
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
      {avoidKeyboard === true ? (
        <KeyboardAvoidingView
          behavior={SCREEN_KEYBOARD_BEHAVIOR}
          style={styles.root}
        >
          {children}
        </KeyboardAvoidingView>
      ) : (
        children
      )}
    </View>
  )
}
