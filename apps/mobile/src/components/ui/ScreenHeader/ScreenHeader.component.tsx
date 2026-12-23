import { View } from 'react-native'

import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import { IconButton } from '@/components/ui/IconButton/IconButton.component'
import { screenHeaderStyles } from '@/components/ui/ScreenHeader/ScreenHeader.style'
import type { IScreenHeaderProps } from '@/components/ui/ScreenHeader/ScreenHeader.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const ScreenHeader = ({
  actionLabel,
  actionName,
  backLabel,
  elevated,
  onAction,
  onBack,
  title
}: IScreenHeaderProps) => {
  const styles = useThemedStyles({ styles: screenHeaderStyles })

  const hasAction =
    actionName !== undefined &&
    actionLabel !== undefined &&
    onAction !== undefined

  return (
    <View style={[styles.root, elevated === true && styles.elevated]}>
      <View style={styles.slot}>
        {onBack !== undefined && (
          <IconButton
            accessibilityLabel={backLabel}
            name={ICON_NAME.CHEVRON_LEFT}
            onPress={onBack}
          />
        )}
      </View>

      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={styles.title}
      >
        {title}
      </Text>

      <View style={styles.slot}>
        {hasAction ? (
          <IconButton
            accessibilityLabel={actionLabel}
            name={actionName}
            onPress={onAction}
          />
        ) : null}
      </View>
    </View>
  )
}
