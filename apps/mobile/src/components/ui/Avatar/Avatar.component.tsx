import { FONT_FAMILY } from '@app/tokens'
import { View } from 'react-native'

import {
  AVATAR_DEFAULT_SIZE,
  AVATAR_FONT_SIZES
} from '@/components/ui/Avatar/Avatar.constant'
import {
  AVATAR_BORDER_RADIUS,
  avatarVariantColors
} from '@/components/ui/Avatar/Avatar.style'
import type { IAvatarProps } from '@/components/ui/Avatar/Avatar.type'
import { Text } from '@/components/ui/Text/Text.component'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'

export const Avatar = ({
  initials,
  size = AVATAR_DEFAULT_SIZE,
  variant = 'neutral'
}: IAvatarProps) => {
  const variantColors = useThemedStyles({ styles: avatarVariantColors })

  const { backgroundColor, textColor } = variantColors[variant]
  const fontSize = AVATAR_FONT_SIZES[size]
  const borderRadius = AVATAR_BORDER_RADIUS[size]

  return (
    <View
      accessible={false}
      style={{
        alignItems: 'center',
        backgroundColor,
        borderRadius,
        height: size,
        justifyContent: 'center',
        width: size
      }}
    >
      <Text
        style={{
          color: textColor,
          fontFamily: FONT_FAMILY.body,
          fontSize,
          fontWeight: '600'
        }}
      >
        {initials}
      </Text>
    </View>
  )
}
