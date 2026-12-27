import type { ReactNode } from 'react'

import type { CHIP_VARIANT } from '@/components/ui/Chip/Chip.constant'

export type ChipVariantType =
  (typeof CHIP_VARIANT)[keyof typeof CHIP_VARIANT]

export interface IChipProps {
  children?: ReactNode
  variant?: ChipVariantType
  /** Renders a 7px status dot before the label (use with variant="success") */
  withDot?: boolean
}
