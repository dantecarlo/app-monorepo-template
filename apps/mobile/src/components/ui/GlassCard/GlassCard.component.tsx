import { BlurView } from 'expo-blur'
import { View } from 'react-native'

import {
  GLASS_CARD_BLUR_INTENSITY,
  GLASS_CARD_PADDING,
  GLASS_CARD_RADIUS
} from '@/components/ui/GlassCard/GlassCard.constant'
import {
  GLASS_CARD_BORDER_RADIUS,
  GLASS_CARD_PADDING_VALUE,
  glassCardStyles as styles
} from '@/components/ui/GlassCard/GlassCard.style'
import type { IGlassCardProps } from '@/components/ui/GlassCard/GlassCard.type'
import { useGlassCard } from '@/components/ui/GlassCard/useGlassCard.hook'

/** Glass surface backed by expo-blur + glass.fill overlay + 1px stroke. */
export const GlassCard = ({
  children,
  padding = GLASS_CARD_PADDING.LG,
  radius = GLASS_CARD_RADIUS.XL,
  style
}: IGlassCardProps) => {
  const borderRadius = GLASS_CARD_BORDER_RADIUS[radius]
  const paddingValue = GLASS_CARD_PADDING_VALUE[padding]
  const { borderColor, overlayColor, tint } = useGlassCard()

  return (
    <View style={[styles.root, { borderColor, borderRadius }, style]}>
      <BlurView
        intensity={GLASS_CARD_BLUR_INTENSITY}
        style={[styles.blur, { borderRadius }]}
        tint={tint}
      />
      <View
        style={[
          styles.overlay,
          { backgroundColor: overlayColor, borderRadius }
        ]}
      />
      <View style={[styles.content, { padding: paddingValue }]}>
        {children}
      </View>
    </View>
  )
}
