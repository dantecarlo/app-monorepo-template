import type { ReactNode } from 'react'
import type { ViewProps } from 'react-native'
import type { ColorValue } from 'react-native'

import {
  GLASS_CARD_BORDER_RADIUS,
  GLASS_CARD_PADDING_VALUE
} from '@/components/ui/GlassCard/GlassCard.style'

export type GlassCardPaddingType = keyof typeof GLASS_CARD_PADDING_VALUE

export type GlassCardRadiusType = keyof typeof GLASS_CARD_BORDER_RADIUS

export interface IGlassCardProps {
  children?: ReactNode
  padding?: GlassCardPaddingType
  radius?: GlassCardRadiusType
  style?: ViewProps['style']
}

export type GlassCardTintType = 'dark' | 'light'

export interface IUseGlassCardResult {
  borderColor: ColorValue
  overlayColor: ColorValue
  tint: GlassCardTintType
}
