import { View } from 'react-native'

import {
  STATUS_MESSAGE_ALERT_TONE,
  STATUS_MESSAGE_ILLUSTRATION_BY_TONE
} from '@/components/ui/StatusMessage/StatusMessage.constant'
import { STATUS_MESSAGE_STYLES } from '@/components/ui/StatusMessage/StatusMessage.style'
import type { IStatusMessageProps } from '@/components/ui/StatusMessage/StatusMessage.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const StatusMessage = ({
  illustration,
  message,
  primaryAction,
  secondaryAction,
  title,
  tone
}: IStatusMessageProps) => {
  const styles = useThemedStyles({ styles: STATUS_MESSAGE_STYLES })
  const hasActions =
    primaryAction !== undefined || secondaryAction !== undefined

  return (
    <View
      accessibilityRole={
        tone === STATUS_MESSAGE_ALERT_TONE ? 'alert' : undefined
      }
      style={styles.container}
    >
      {illustration !== undefined && (
        <View style={styles[STATUS_MESSAGE_ILLUSTRATION_BY_TONE[tone]]}>
          {illustration}
        </View>
      )}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {message !== undefined && (
        <Text style={styles.message}>{message}</Text>
      )}
      {hasActions ? (
        <View style={styles.actions}>
          {primaryAction}
          {secondaryAction}
        </View>
      ) : null}
    </View>
  )
}
