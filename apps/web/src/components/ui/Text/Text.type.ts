import type { ReactNode } from 'react'

import type {
  TEXT_ELEMENT,
  TEXT_TONE,
  TEXT_VARIANT,
  TEXT_WEIGHT
} from '@/components/ui/Text/Text.constant'

export type TextToneType = (typeof TEXT_TONE)[keyof typeof TEXT_TONE]

export type TextVariantType =
  (typeof TEXT_VARIANT)[keyof typeof TEXT_VARIANT]

export type TextWeightType = (typeof TEXT_WEIGHT)[keyof typeof TEXT_WEIGHT]

export type TextElementType =
  (typeof TEXT_ELEMENT)[keyof typeof TEXT_ELEMENT]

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
