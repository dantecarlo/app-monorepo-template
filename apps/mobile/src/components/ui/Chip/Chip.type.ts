import type { ReactNode } from 'react'

import type { CHIP_VARIANT_VARIANTS } from '@/components/ui/Chip/Chip.constant'

export type ChipVariantType = (typeof CHIP_VARIANT_VARIANTS)[number]

export interface IChipProps {
  children: ReactNode
  variant?: ChipVariantType
  withDot?: boolean
}
