import type { ReactNode } from 'react'

import type { ChipVariantType } from '@/components/ui/Chip/Chip.constant'

export interface IChipProps {
  children?: ReactNode
  variant?: ChipVariantType
  /** Renders a 7px status dot before the label (use with variant="success") */
  withDot?: boolean
}
