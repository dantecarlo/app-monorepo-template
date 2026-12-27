import type { ReactNode } from 'react'

import type {
  GLASS_CARD_PADDING,
  GLASS_CARD_RADIUS
} from '@/components/ui/GlassCard/GlassCard.constant'

export type GlassCardPaddingType =
  (typeof GLASS_CARD_PADDING)[keyof typeof GLASS_CARD_PADDING]

export type GlassCardRadiusType =
  (typeof GLASS_CARD_RADIUS)[keyof typeof GLASS_CARD_RADIUS]

export interface IGlassCardProps {
  'aria-label'?: string
  children?: ReactNode
  className?: string
  padding?: GlassCardPaddingType
  radius?: GlassCardRadiusType
}
