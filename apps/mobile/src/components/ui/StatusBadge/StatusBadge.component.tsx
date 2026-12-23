import { View } from 'react-native'

import {
  STATUS_BADGE_TONE,
  statusBadgeToneColors
} from '@/components/ui/StatusBadge/StatusBadge.constant'
import { statusBadgeStyles as styles } from '@/components/ui/StatusBadge/StatusBadge.style'
import type { IStatusBadgeProps } from '@/components/ui/StatusBadge/StatusBadge.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const StatusBadge = ({
  label,
  tone = STATUS_BADGE_TONE.NEUTRAL
}: IStatusBadgeProps) => {
  const toneColors = useThemedStyles({ styles: statusBadgeToneColors })

  const { bg, dot, text } = toneColors[tone]

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text style={[styles.label, { color: text }]}>{label}</Text>
    </View>
  )
}
