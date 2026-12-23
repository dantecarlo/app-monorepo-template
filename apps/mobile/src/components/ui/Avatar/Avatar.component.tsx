import { View } from 'react-native'

import {
  AVATAR_DEFAULT_SIZE,
  AVATAR_FONT_SIZES,
  AVATAR_VARIANT
} from '@/components/ui/Avatar/Avatar.constant'
import {
  AVATAR_BORDER_RADIUS,
  avatarStyles,
  avatarVariantColors
} from '@/components/ui/Avatar/Avatar.style'
import type { IAvatarProps } from '@/components/ui/Avatar/Avatar.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const Avatar = ({
  initials,
  size = AVATAR_DEFAULT_SIZE,
  variant = AVATAR_VARIANT.NEUTRAL
}: IAvatarProps) => {
  const variantColors = useThemedStyles({ styles: avatarVariantColors })

  const { backgroundColor, textColor } = variantColors[variant]
  const fontSize = AVATAR_FONT_SIZES[size]
  const borderRadius = AVATAR_BORDER_RADIUS[size]

  return (
    <View
      accessible={false}
      style={[
        avatarStyles.frame,
        { backgroundColor, borderRadius, height: size, width: size }
      ]}
    >
      <Text
        style={[avatarStyles.initials, { color: textColor, fontSize }]}
      >
        {initials}
      </Text>
    </View>
  )
}
