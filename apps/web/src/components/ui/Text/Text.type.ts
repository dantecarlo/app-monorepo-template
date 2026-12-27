import type { ReactNode } from 'react'

import type {
  TEXT_TONE_VARIANTS,
  TEXT_VARIANT_VARIANTS,
  TEXT_WEIGHT_VARIANTS
} from '@/components/ui/Text/Text.constant'

export type TextToneType = (typeof TEXT_TONE_VARIANTS)[number]

export type TextVariantType = (typeof TEXT_VARIANT_VARIANTS)[number]

export type TextWeightType = (typeof TEXT_WEIGHT_VARIANTS)[number]

export type TextElementType = 'div' | 'h1' | 'h2' | 'h3' | 'p' | 'span'

export interface ITextProps {
  /** The element rendered; a `span` by default. */
  as?: TextElementType
  children: ReactNode
  /** Positioning classes only: the look comes from the variant. */
  className?: string
  tone?: TextToneType
  variant?: TextVariantType
  weight?: TextWeightType
}
