import { CHIP_DOT, chipVariants } from '@/components/ui/Chip/Chip.style'
import type { IChipProps } from '@/components/ui/Chip/Chip.type'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const Chip = ({ children, variant, withDot }: IChipProps) => {
  return (
    <span className={chipVariants({ variant })}>
      {withDot === true && (
        <span aria-hidden="true" className={CHIP_DOT} />
      )}
      {children}
    </span>
  )
}
