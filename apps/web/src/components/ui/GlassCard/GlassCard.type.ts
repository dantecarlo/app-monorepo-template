import type { ReactNode } from 'react'

import type {
  GLASS_CARD_PADDING_VARIANTS,
  GLASS_CARD_RADIUS_VARIANTS
} from '@/components/ui/GlassCard/GlassCard.constant'

export type GlassCardPaddingType =
  (typeof GLASS_CARD_PADDING_VARIANTS)[number]

export type GlassCardRadiusType =
  (typeof GLASS_CARD_RADIUS_VARIANTS)[number]

export interface IGlassCardProps {
  'aria-label'?: string
  children?: ReactNode
  className?: string
  padding?: GlassCardPaddingType
  radius?: GlassCardRadiusType
}
