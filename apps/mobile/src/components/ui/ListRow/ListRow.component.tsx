import { OPACITY } from '@app/tokens'
import { Pressable, View } from 'react-native'

import { listRowStyles } from '@/components/ui/ListRow/ListRow.style'
import type { IListRowProps } from '@/components/ui/ListRow/ListRow.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

/** Generic list item with optional leading/trailing slots and divider. */
export const ListRow = ({
  isFirst = false,
  leading,
  onPress,
  subtitle,
  title,
  trailing
}: IListRowProps) => {
  const styles = useThemedStyles({ styles: listRowStyles })

  const containerStyle = [
    styles.container,
    isFirst ? undefined : styles.divider
  ]

  const inner = (
    <>
      {leading !== undefined && (
        <View style={styles.leading}>{leading}</View>
      )}
      <View style={styles.textBlock}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle !== undefined && (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing !== undefined && (
        <View style={styles.trailing}>{trailing}</View>
      )}
    </>
  )

  if (onPress !== undefined) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          ...containerStyle,
          pressed && { opacity: OPACITY.pressed }
        ]}
      >
        {inner}
      </Pressable>
    )
  }

  return <View style={containerStyle}>{inner}</View>
}
