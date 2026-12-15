import { View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'
import {
  itemCard,
  statusColor
} from '@/screens/ItemsDashboard/components/ItemCard/ItemCard.style'
import type { IItemCardProps } from '@/screens/ItemsDashboard/components/ItemCard/ItemCard.type'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const ItemCard = ({ isLast = false, item }: IItemCardProps) => {
  const { t } = useAppTranslator()
  const styles = useThemedStyles({ styles: itemCard })
  const statusColors = useThemedStyles({ styles: statusColor })

  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      {/* Author avatar */}
      <View style={styles.avatar}>
        <Text style={styles.avatarText} variant="label">
          {item.authorInitials}
        </Text>
      </View>

      {/* Main content */}
      <View style={styles.middle}>
        <Text numberOfLines={1} variant="body">
          {item.title}
        </Text>
        <Text
          numberOfLines={1}
          style={styles.description}
          variant="caption"
        >
          {item.description}
        </Text>
        <View style={styles.meta}>
          <View style={styles.categoryBadge}>
            <Text variant="caption">{item.category}</Text>
          </View>
          {item.authorLabel ? (
            <Text variant="caption">{item.authorLabel}</Text>
          ) : null}
        </View>
      </View>

      {/* Time + status */}
      <View style={styles.right}>
        <Text variant="caption">
          {t({
            key: `items.age.${item.age.unit}`,
            params: { count: item.age.count }
          })}
        </Text>
        <Text
          style={{ color: statusColors[item.status] }}
          variant="caption"
        >
          {t({ key: `items.status.${item.status}` })}
        </Text>
      </View>
    </View>
  )
}
