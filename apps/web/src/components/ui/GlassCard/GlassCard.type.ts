import type { ReactNode } from 'react'

import type {
  GlassCardPaddingType,
  GlassCardRadiusType
} from '@/components/ui/GlassCard/GlassCard.constant'

export interface IGlassCardProps {
  'aria-label'?: string
  children?: ReactNode
  className?: string
  padding?: GlassCardPaddingType
  radius?: GlassCardRadiusType
}
