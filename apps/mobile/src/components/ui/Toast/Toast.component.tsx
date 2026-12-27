import { Pressable, View } from 'react-native'

import { Text } from '@/components/ui/Text/Text.component'
import {
  TOAST_DISMISS_GLYPH,
  TOAST_VIEWPORT_POINTER_EVENTS,
  toastDotColor
} from '@/components/ui/Toast/Toast.constant'
import { toastStyles } from '@/components/ui/Toast/Toast.style'
import type { IToastProps } from '@/components/ui/Toast/Toast.type'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

// The toast viewport: each toast it is given as an alert, with a dismiss
// control that hands the toast back to `onDismiss`.
export const Toast = ({ onDismiss, toasts }: IToastProps) => {
  const { t } = useAppTranslator()
  const dotColors = useThemedStyles({ styles: toastDotColor })
  const styles = useThemedStyles({ styles: toastStyles })

  if (toasts.length === 0) {
    return null
  }

  return (
    <View
      pointerEvents={TOAST_VIEWPORT_POINTER_EVENTS}
      style={styles.viewport}
    >
      {toasts.map((toast) => (
        <View
          accessibilityLabel={toast.message}
          accessibilityRole="alert"
          key={toast.id}
          style={styles.pill}
        >
          <View
            style={[
              styles.dot,
              { backgroundColor: dotColors[toast.variant] }
            ]}
          />
          <Text style={styles.message}>{toast.message}</Text>
          <Pressable
            accessibilityLabel={t({ key: 'common.dismiss' })}
            accessibilityRole="button"
            onPress={() => onDismiss({ id: toast.id })}
          >
            <Text style={styles.dismissGlyph}>{TOAST_DISMISS_GLYPH}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  )
}
